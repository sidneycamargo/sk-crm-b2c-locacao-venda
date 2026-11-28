import { createHash, randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { authenticate, signToken } from '../auth.js'
import { config } from '../config.js'
import { knex } from '../db/knex.js'
import { createRoles, slugify, uniqueSlug } from '../db/seed.js'
import { badRequest, HttpError, notFound, unauthorized, zodToHttp } from '../errors.js'
import { newId } from '../ids.js'
import { sendPasswordReset } from '../mailer.js'
import { toUser } from '../serialize.js'

const registerBody = z.object({
  companyName: z.string().trim().min(1, 'O nome da empresa é obrigatório.').max(255),
  fullName: z.string().trim().min(1, 'O nome completo é obrigatório.').max(255),
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido.').max(191),
  password: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.').max(200),
})
const loginBody = z.object({ email: z.string().trim().toLowerCase(), password: z.string() })
const forgotBody = z.object({
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
})
const resetBody = z.object({
  token: z.string().min(10),
  password: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.').max(200),
})

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex')
// Hash falso para igualar o tempo de resposta quando o e-mail não existe (evita enumeração).
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 12)

/** Perfil + permissões da role, no formato consumido pelo front. */
async function profile(userId: string) {
  const row = await knex('users').where({ id: userId }).first()
  if (!row) throw notFound('Usuário não encontrado.')
  const role = row.role_id ? await knex('roles').where({ id: row.role_id }).first() : null
  return {
    ...toUser(row),
    permissions: {
      canViewCashFlow: Boolean(role?.can_view_cash_flow),
      canManageCashFlow: Boolean(role?.can_manage_cash_flow),
    },
  }
}

export async function authRoutes(app: FastifyInstance) {
  const strict = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }

  // Equivalente ao /backend/v1/register do PocketBase: cria tenant + role Owner + usuário.
  app.post('/auth/register', strict, async (req) => {
    const parsed = registerBody.safeParse(req.body)
    if (!parsed.success) throw zodToHttp(parsed.error)
    const { companyName, fullName, email, password } = parsed.data

    if (await knex('users').where({ email }).first()) {
      throw badRequest('Email already in use', {
        email: { code: 'validation_not_unique', message: 'Este email já está em uso.' },
      })
    }
    const passwordHash = await bcrypt.hash(password, 12)
    const userId = newId()
    try {
      await knex.transaction(async (trx) => {
        const tenantId = newId()
        await trx('tenants').insert({
          id: tenantId,
          name: companyName,
          slug: await uniqueSlug(trx as any, slugify(companyName)),
          active: true,
          created_at: new Date(),
          updated_at: new Date(),
        })
        const roles = await createRoles(trx as any, tenantId)
        await trx('users').insert({
          id: userId,
          email,
          password_hash: passwordHash,
          name: fullName,
          tenant_id: tenantId,
          role_id: roles['Owner'],
          verified: false,
          created_at: new Date(),
          updated_at: new Date(),
        })
      })
    } catch (e: any) {
      // corrida: e-mail inserido entre a checagem e o insert
      const duplicated = e?.code === '23505' || e?.code === 'ER_DUP_ENTRY'
      if (duplicated && (await knex('users').where({ email }).first())) {
        throw badRequest('Email already in use', {
          email: { code: 'validation_not_unique', message: 'Este email já está em uso.' },
        })
      }
      throw e
    }
    return { id: userId, email }
  })

  app.post('/auth/login', strict, async (req) => {
    const parsed = loginBody.safeParse(req.body)
    if (!parsed.success) throw unauthorized('E-mail ou senha inválidos.')
    const user = await knex('users').where({ email: parsed.data.email }).first()
    const ok = await bcrypt.compare(parsed.data.password, user?.password_hash ?? DUMMY_HASH)
    if (!user || !ok) throw unauthorized('E-mail ou senha inválidos.')
    return { token: signToken(user.id, user.token_version), user: await profile(user.id) }
  })

  app.get('/auth/me', async (req) => {
    const user = await authenticate(req)
    return profile(user.id)
  })

  // Resposta sempre igual, exista ou não o e-mail (não revela cadastro).
  app.post('/auth/forgot-password', strict, async (req) => {
    const parsed = forgotBody.safeParse(req.body)
    if (!parsed.success) throw zodToHttp(parsed.error)
    const user = await knex('users').where({ email: parsed.data.email }).first()
    if (user) {
      const token = randomBytes(32).toString('hex')
      await knex('password_resets').insert({
        id: newId(),
        user_id: user.id,
        token_hash: sha256(token),
        expires_at: new Date(Date.now() + 60 * 60 * 1000),
        used: false,
        created_at: new Date(),
      })
      sendPasswordReset(user.email, `${config.appUrl}/reset-password?token=${token}`).catch((e) =>
        app.log.error(e, 'falha ao enviar e-mail de recuperação'),
      )
    }
    return { ok: true }
  })

  app.post('/auth/reset-password', strict, async (req) => {
    const parsed = resetBody.safeParse(req.body)
    if (!parsed.success) throw zodToHttp(parsed.error)
    const hash = sha256(parsed.data.token)
    const passwordHash = await bcrypt.hash(parsed.data.password, 12)
    await knex.transaction(async (trx) => {
      // update condicional atômico: só um uso do token vence
      const used = await trx('password_resets')
        .where({ token_hash: hash, used: false })
        .where('expires_at', '>', new Date())
        .update({ used: true })
      if (!used) throw new HttpError(400, 'Token inválido ou expirado.')
      const reset = await trx('password_resets').where({ token_hash: hash }).first()
      // invalida os demais links pendentes e as sessões abertas
      await trx('password_resets').where({ user_id: reset.user_id }).update({ used: true })
      await trx('users')
        .where({ id: reset.user_id })
        .update({
          password_hash: passwordHash,
          token_version: trx.raw('token_version + 1'),
          updated_at: new Date(),
        })
    })
    return { ok: true }
  })
}
