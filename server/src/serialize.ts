/** Converte linhas do banco (snake_case) para o formato do contrato do front (estilo PocketBase). */

type Row = Record<string, any>

const iso = (v: unknown): string =>
  v instanceof Date ? v.toISOString() : new Date(String(v)).toISOString()
const isoOrUndef = (v: unknown) => (v == null ? undefined : iso(v))
const undef = <T>(v: T | null | undefined) => v ?? undefined

export const toTenant = (r: Row) => ({
  id: r.id,
  name: r.name,
  slug: r.slug,
  active: Boolean(r.active),
  created: iso(r.created_at),
  updated: iso(r.updated_at),
})

export const toRole = (r: Row) => ({
  id: r.id,
  tenant: r.tenant_id,
  name: r.name,
  permissions: typeof r.permissions === 'string' ? JSON.parse(r.permissions) : undef(r.permissions),
  can_view_cash_flow: Boolean(r.can_view_cash_flow),
  can_manage_cash_flow: Boolean(r.can_manage_cash_flow),
  created: iso(r.created_at),
  updated: iso(r.updated_at),
})

export const toContact = (r: Row) => ({
  id: r.id,
  tenant: r.tenant_id,
  name: r.name,
  email: undef(r.email),
  phone: undef(r.phone),
  type: undef(r.type),
  source: undef(r.source),
  created: iso(r.created_at),
  updated: iso(r.updated_at),
})

export const toMessage = (r: Row) => ({
  id: r.id,
  tenant: r.tenant_id,
  contact: undef(r.contact_id),
  content: r.content,
  platform: r.platform,
  direction: r.direction,
  created: iso(r.created_at),
  updated: iso(r.updated_at),
})

export const toCashFlowEntry = (r: Row) => ({
  id: r.id,
  tenant: r.tenant_id,
  type: r.type,
  description: r.description,
  category: r.category,
  amount: Number(r.amount),
  status: r.status,
  due_date: isoOrUndef(r.due_date),
  created: iso(r.created_at),
  updated: iso(r.updated_at),
})

export const toUser = (r: Row) => ({
  id: r.id,
  email: r.email,
  name: r.name ?? '',
  avatar: undef(r.avatar),
  tenant: undef(r.tenant_id),
  role: undef(r.role_id),
  created: iso(r.created_at),
  updated: iso(r.updated_at),
})

export const toAppearance = (r: Row) => ({
  theme: r.theme,
  accent: r.accent,
  kanban_stages:
    typeof r.kanban_stages === 'string' ? JSON.parse(r.kanban_stages) : (r.kanban_stages ?? []),
})
