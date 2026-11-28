import jwt from 'jsonwebtoken'
import type { FastifyRequest } from 'fastify'
import { config } from './config.js'
import { knex } from './db/knex.js'
import { forbidden, unauthorized } from './errors.js'

export interface AuthUser {
  id: string
  email: string
  tenantId: string | null
  roleId: string | null
  canViewCashFlow: boolean
  canManageCashFlow: boolean
}

declare module 'fastify' {
  interface FastifyRequest {
    auth?: AuthUser
  }
}

export function signToken(userId: string, tokenVersion: number): string {
  return jwt.sign({ sub: userId, ver: tokenVersion }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  })
}

/** Valida o Bearer token e carrega usuário + permissões da role do banco (sempre atualizadas). */
export async function authenticate(req: FastifyRequest): Promise<AuthUser> {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) throw unauthorized()
  let userId: string
  let tokenVersion: unknown
  try {
    const payload = jwt.verify(header.slice(7), config.jwtSecret) as jwt.JwtPayload
    userId = String(payload.sub)
    tokenVersion = payload.ver
  } catch {
    throw unauthorized('Sessão inválida ou expirada.')
  }
  const row = await knex('users')
    .leftJoin('roles', 'roles.id', 'users.role_id')
    .where('users.id', userId)
    .select(
      'users.id',
      'users.email',
      'users.tenant_id',
      'users.role_id',
      'users.token_version',
      'roles.can_view_cash_flow',
      'roles.can_manage_cash_flow',
    )
    .first()
  if (!row) throw unauthorized('Usuário não encontrado.')
  if (row.token_version !== tokenVersion) throw unauthorized('Sessão inválida ou expirada.')
  const user: AuthUser = {
    id: row.id,
    email: row.email,
    tenantId: row.tenant_id,
    roleId: row.role_id,
    canViewCashFlow: Boolean(row.can_view_cash_flow),
    canManageCashFlow: Boolean(row.can_manage_cash_flow),
  }
  req.auth = user
  return user
}

/** Autentica e exige tenant vinculado; devolve o tenantId. */
export async function requireTenant(
  req: FastifyRequest,
): Promise<{ user: AuthUser; tenantId: string }> {
  const user = await authenticate(req)
  if (!user.tenantId) throw forbidden('Usuário sem tenant vinculado.')
  return { user, tenantId: user.tenantId }
}
