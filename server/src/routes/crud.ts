import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { requireTenant } from '../auth.js'
import { knex } from '../db/knex.js'
import { emit } from '../events.js'
import { forbidden, notFound, zodToHttp } from '../errors.js'
import { newId } from '../ids.js'
import { paginate } from '../query.js'
import { toCashFlowEntry, toContact, toMessage, toRole, toTenant } from '../serialize.js'

const optStr = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null))

const contactBody = z.object({
  name: z.string().trim().min(1, 'O nome é obrigatório.').max(255),
  email: z
    .union([z.literal(''), z.string().trim().email('E-mail inválido.').max(255)])
    .nullish()
    .transform((v) => v || null),
  phone: optStr(50),
  type: optStr(50),
  source: optStr(100),
})

const messageBody = z.object({
  contact: z.string().max(15).nullish(),
  content: z.string().min(1, 'A mensagem é obrigatória.').max(10000),
  platform: z.enum(['whatsapp', 'facebook', 'instagram']),
  direction: z.enum(['inbound', 'outbound']),
})

// Aceita "2025-01-31", ISO e o formato PocketBase "2025-01-31 12:00:00.000Z".
const dateField = z
  .string()
  .nullish()
  .transform((v, ctx) => {
    if (!v) return null
    const d = new Date(v.includes('T') ? v : v.replace(' ', 'T'))
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: 'custom', message: 'Data inválida.' })
      return z.NEVER
    }
    return d
  })

const cashFlowBody = z.object({
  type: z.enum(['entrada', 'saida']),
  description: z.string().trim().min(1, 'A descrição é obrigatória.').max(255),
  category: z.enum([
    'aluguel_recebido',
    'venda_imovel',
    'sinal_locacao',
    'manutencao',
    'comissao',
    'impostos',
    'despesas_administrativas',
    'outras',
  ]),
  amount: z.coerce.number().min(0, 'O valor não pode ser negativo.').max(999_999_999_999),
  status: z.enum(['pago', 'pendente']),
  due_date: dateField,
})

function parse<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const r = schema.safeParse(data)
  if (!r.success) throw zodToHttp(r.error)
  return r.data
}

const now = () => new Date()

export async function crudRoutes(app: FastifyInstance) {
  // ---------------- CONTACTS ----------------
  app.get('/contacts', async (req) => {
    const { tenantId } = await requireTenant(req)
    const { rows, ...meta } = await paginate(
      knex('contacts').where({ tenant_id: tenantId }),
      req.query,
      ['created_at', 'updated_at', 'name', 'email', 'type', 'source'],
    )
    return { items: rows.map(toContact), ...meta }
  })

  app.get('/contacts/:id', async (req) => {
    const { tenantId } = await requireTenant(req)
    const row = await knex('contacts')
      .where({ id: (req.params as any).id, tenant_id: tenantId })
      .first()
    if (!row) throw notFound()
    return toContact(row)
  })

  app.post('/contacts', async (req) => {
    const { tenantId } = await requireTenant(req)
    const body = parse(contactBody, req.body)
    const id = newId()
    await knex('contacts').insert({
      id,
      tenant_id: tenantId,
      ...body,
      created_at: now(),
      updated_at: now(),
    })
    emit(tenantId, 'contacts', 'create', id)
    return toContact(await knex('contacts').where({ id }).first())
  })

  app.patch('/contacts/:id', async (req) => {
    const { tenantId } = await requireTenant(req)
    const id = (req.params as any).id
    const body = parse(contactBody.partial(), req.body)
    const n = await knex('contacts')
      .where({ id, tenant_id: tenantId })
      .update({ ...body, updated_at: now() })
    if (!n) throw notFound()
    emit(tenantId, 'contacts', 'update', id)
    return toContact(await knex('contacts').where({ id }).first())
  })

  app.delete('/contacts/:id', async (req, reply) => {
    const { tenantId } = await requireTenant(req)
    const id = (req.params as any).id
    const n = await knex('contacts').where({ id, tenant_id: tenantId }).delete()
    if (!n) throw notFound()
    emit(tenantId, 'contacts', 'delete', id)
    return reply.code(204).send()
  })

  // ---------------- MESSAGES ----------------
  app.get('/messages', async (req) => {
    const { tenantId } = await requireTenant(req)
    const { rows, ...meta } = await paginate(
      knex('messages').where({ tenant_id: tenantId }),
      req.query,
      ['created_at', 'updated_at'],
    )
    return { items: rows.map(toMessage), ...meta }
  })

  app.post('/messages', async (req) => {
    const { tenantId } = await requireTenant(req)
    const body = parse(messageBody, req.body)
    if (body.contact) {
      // o contato precisa ser do mesmo tenant (evita vincular mensagem a contato alheio)
      const c = await knex('contacts').where({ id: body.contact, tenant_id: tenantId }).first()
      if (!c) throw notFound('Contato não encontrado.')
    }
    const id = newId()
    await knex('messages').insert({
      id,
      tenant_id: tenantId,
      contact_id: body.contact ?? null,
      content: body.content,
      platform: body.platform,
      direction: body.direction,
      created_at: now(),
      updated_at: now(),
    })
    if (body.contact)
      await knex('contacts').where({ id: body.contact }).update({ updated_at: now() })
    emit(tenantId, 'messages', 'create', id)
    return toMessage(await knex('messages').where({ id }).first())
  })

  // ---------------- CASH FLOW (exige permissão da role) ----------------
  app.get('/cash-flow-entries', async (req) => {
    const { user, tenantId } = await requireTenant(req)
    if (!user.canViewCashFlow) throw forbidden()
    const { rows, ...meta } = await paginate(
      knex('cash_flow_entries').where({ tenant_id: tenantId }),
      req.query,
      ['created_at', 'updated_at', 'due_date', 'amount', 'description'],
    )
    return { items: rows.map(toCashFlowEntry), ...meta }
  })

  app.get('/cash-flow-entries/:id', async (req) => {
    const { user, tenantId } = await requireTenant(req)
    if (!user.canViewCashFlow) throw forbidden()
    const row = await knex('cash_flow_entries')
      .where({ id: (req.params as any).id, tenant_id: tenantId })
      .first()
    if (!row) throw notFound()
    return toCashFlowEntry(row)
  })

  app.post('/cash-flow-entries', async (req) => {
    const { user, tenantId } = await requireTenant(req)
    if (!user.canManageCashFlow) throw forbidden()
    const body = parse(cashFlowBody, req.body)
    const id = newId()
    await knex('cash_flow_entries').insert({
      id,
      tenant_id: tenantId,
      ...body,
      created_at: now(),
      updated_at: now(),
    })
    emit(tenantId, 'cash_flow_entries', 'create', id)
    return toCashFlowEntry(await knex('cash_flow_entries').where({ id }).first())
  })

  app.patch('/cash-flow-entries/:id', async (req) => {
    const { user, tenantId } = await requireTenant(req)
    if (!user.canManageCashFlow) throw forbidden()
    const id = (req.params as any).id
    const body = parse(cashFlowBody.partial(), req.body)
    const n = await knex('cash_flow_entries')
      .where({ id, tenant_id: tenantId })
      .update({ ...body, updated_at: now() })
    if (!n) throw notFound()
    emit(tenantId, 'cash_flow_entries', 'update', id)
    return toCashFlowEntry(await knex('cash_flow_entries').where({ id }).first())
  })

  app.delete('/cash-flow-entries/:id', async (req, reply) => {
    const { user, tenantId } = await requireTenant(req)
    if (!user.canManageCashFlow) throw forbidden()
    const id = (req.params as any).id
    const n = await knex('cash_flow_entries').where({ id, tenant_id: tenantId }).delete()
    if (!n) throw notFound()
    emit(tenantId, 'cash_flow_entries', 'delete', id)
    return reply.code(204).send()
  })

  // ---------------- TENANTS / ROLES (somente leitura, do próprio tenant) ----------------
  app.get('/tenants', async (req) => {
    const { tenantId } = await requireTenant(req)
    const { rows, ...meta } = await paginate(knex('tenants').where({ id: tenantId }), req.query, [
      'created_at',
      'name',
      'slug',
    ])
    return { items: rows.map(toTenant), ...meta }
  })

  app.get('/roles', async (req) => {
    const { tenantId } = await requireTenant(req)
    const { rows, ...meta } = await paginate(
      knex('roles').where({ tenant_id: tenantId }),
      req.query,
      ['created_at', 'name'],
    )
    return { items: rows.map(toRole), ...meta }
  })
}
