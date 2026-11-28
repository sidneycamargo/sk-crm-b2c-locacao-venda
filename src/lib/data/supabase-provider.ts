import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type {
  Contact,
  DataProviderContract,
  ListOptions,
  ListResult,
  Message,
  MessageDirection,
  MessagePlatform,
  NewContact,
  NewMessage,
  Role,
  Tenant,
  UnsubscribeFn,
} from './types'

/**
 * Implementação Supabase/PostgreSQL do contrato de dados.
 *
 * Requer as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY e o schema
 * de supabase/schema.sql aplicado no projeto Supabase. O isolamento por
 * tenant é garantido pelas políticas de RLS do banco (ver schema.sql).
 *
 * Os nomes de coluna no Postgres usam snake_case (tenant_id, contact_id,
 * created_at…); o contrato expõe os mesmos nomes de campo do PocketBase
 * (tenant, contact, created…) via mapeadores abaixo.
 */

const DEFAULT_PAGE_SIZE = 100

type ContactRow = {
  id: string
  tenant_id: string
  name: string
  email: string | null
  phone: string | null
  type: string | null
  source: string | null
  created_at: string
  updated_at: string
}

type MessageRow = {
  id: string
  tenant_id: string
  contact_id: string | null
  content: string
  platform: MessagePlatform
  direction: MessageDirection
  created_at: string
  updated_at: string
}

type TenantRow = {
  id: string
  name: string
  slug: string
  active: boolean
  created_at: string
  updated_at: string
}

type RoleRow = {
  id: string
  tenant_id: string
  name: string
  permissions: unknown
  created_at: string
  updated_at: string
}

function rowToContact(row: ContactRow): Contact {
  return {
    id: row.id,
    tenant: row.tenant_id,
    name: row.name,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    type: row.type ?? undefined,
    source: row.source ?? undefined,
    created: row.created_at,
    updated: row.updated_at,
  }
}

function rowToMessage(row: MessageRow): Message {
  return {
    id: row.id,
    tenant: row.tenant_id,
    contact: row.contact_id ?? undefined,
    content: row.content,
    platform: row.platform,
    direction: row.direction,
    created: row.created_at,
    updated: row.updated_at,
  }
}

function rowToTenant(row: TenantRow): Tenant {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    active: row.active,
    created: row.created_at,
    updated: row.updated_at,
  }
}

function rowToRole(row: RoleRow): Role {
  return {
    id: row.id,
    tenant: row.tenant_id,
    name: row.name,
    permissions: row.permissions ?? undefined,
    created: row.created_at,
    updated: row.updated_at,
  }
}

/** Converte o sort estilo PocketBase ('-created', 'name') para PostgREST. */
function toPostgrestOrder(sort?: string): string | undefined {
  if (!sort) return undefined
  return sort
    .split(',')
    .map((part) => {
      const desc = part.trim().startsWith('-')
      const field = part.trim().replace(/^-/, '')
      const column = { created: 'created_at', updated: 'updated_at' }[field] ?? field
      return `${column}.${desc ? 'desc' : 'asc'}`
    })
    .join(',')
}

function pageParams(options?: ListOptions) {
  const page = options?.page ?? 1
  const perPage = options?.perPage ?? DEFAULT_PAGE_SIZE
  const from = (page - 1) * perPage
  return { page, perPage, from, to: from + perPage - 1 }
}

export class SupabaseDataProvider implements DataProviderContract {
  readonly provider = 'supabase' as const
  private client: SupabaseClient

  constructor(client: SupabaseClient) {
    this.client = client
  }

  private applyList<T extends Record<string, unknown>>(
    query: any,
    table: string,
    options?: ListOptions,
  ) {
    let q = query.from(table).select('*')
    const order = toPostgrestOrder(options?.sort)
    if (order) q = q.order(order)
    const { from, to } = pageParams(options)
    q = q.range(from, to)
    return q as T
  }

  private toListResult<T>(res: { data: T[] | null; count: number | null }): ListResult<T> {
    return {
      items: res.data ?? [],
      totalItems: res.count ?? res.data?.length ?? 0,
      page: 1,
      perPage: res.data?.length ?? 0,
    }
  }

  async listContacts(options?: ListOptions): Promise<ListResult<Contact>> {
    const { from, to } = pageParams(options)
    let q = this.client.from('contacts').select('*', { count: 'exact' }).range(from, to)
    const order = toPostgrestOrder(options?.sort)
    if (order) q = q.order(order)
    const res = await q
    if (res.error) throw res.error
    return this.toListResult<Contact>({
      data: (res.data ?? []).map(rowToContact),
      count: res.count,
    })
  }

  async getContact(id: string): Promise<Contact> {
    const res = await this.client.from('contacts').select('*').eq('id', id).single()
    if (res.error) throw res.error
    return rowToContact(res.data as ContactRow)
  }

  async createContact(data: NewContact): Promise<Contact> {
    const payload = {
      tenant_id: data.tenant,
      name: data.name,
      email: data.email ?? null,
      phone: data.phone ?? null,
      type: data.type ?? null,
      source: data.source ?? null,
    }
    const res = await this.client.from('contacts').insert(payload).select('*').single()
    if (res.error) throw res.error
    return rowToContact(res.data as ContactRow)
  }

  async listMessages(options?: ListOptions): Promise<ListResult<Message>> {
    const { from, to } = pageParams(options)
    let q = this.client.from('messages').select('*', { count: 'exact' }).range(from, to)
    const order = toPostgrestOrder(options?.sort)
    if (order) q = q.order(order)
    const res = await q
    if (res.error) throw res.error
    return this.toListResult<Message>({
      data: (res.data ?? []).map(rowToMessage),
      count: res.count,
    })
  }

  async createMessage(data: NewMessage): Promise<Message> {
    const payload = {
      tenant_id: data.tenant,
      contact_id: data.contact ?? null,
      content: data.content,
      platform: data.platform,
      direction: data.direction,
    }
    const res = await this.client.from('messages').insert(payload).select('*').single()
    if (res.error) throw res.error
    return rowToMessage(res.data as MessageRow)
  }

  async listTenants(options?: ListOptions): Promise<ListResult<Tenant>> {
    const { from, to } = pageParams(options)
    let q = this.client.from('tenants').select('*', { count: 'exact' }).range(from, to)
    const order = toPostgrestOrder(options?.sort)
    if (order) q = q.order(order)
    const res = await q
    if (res.error) throw res.error
    return this.toListResult<Tenant>({
      data: (res.data ?? []).map(rowToTenant),
      count: res.count,
    })
  }

  async listRoles(options?: ListOptions): Promise<ListResult<Role>> {
    const { from, to } = pageParams(options)
    let q = this.client.from('roles').select('*', { count: 'exact' }).range(from, to)
    const order = toPostgrestOrder(options?.sort)
    if (order) q = q.order(order)
    const res = await q
    if (res.error) throw res.error
    return this.toListResult<Role>({
      data: (res.data ?? []).map(rowToRole),
      count: res.count,
    })
  }

  async subscribe(
    collection: 'contacts' | 'messages',
    callback: () => void,
  ): Promise<UnsubscribeFn> {
    const channel = this.client
      .channel(`${collection}-changes`)
      .on('postgres_changes', { event: '*', schema: 'public', table: collection }, () => callback())
      .subscribe()

    return () => {
      void this.client.removeChannel(channel)
    }
  }
}
