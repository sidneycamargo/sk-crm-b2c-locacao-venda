import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type {
  CashFlowCategory,
  CashFlowEntry,
  CashFlowStatus,
  CashFlowType,
  Contact,
  DataProviderContract,
  ListOptions,
  ListResult,
  Message,
  MessageDirection,
  MessagePlatform,
  NewCashFlowEntry,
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

/** Campos extras de cadastro (opcional no banco: base antiga sem as colunas). */
type ContactExtras = {
  document_type?: string | null
  document_number?: string | null
  sexo?: string | null
  data_nascimento?: string | null
  estado_civil?: string | null
  nacionalidade?: string | null
  profissao?: string | null
  endereco?: string | null
  numero?: string | null
  complemento?: string | null
  bairro?: string | null
  cidade?: string | null
  estado?: string | null
  cep?: string | null
  extra_phones?: { value: string; label?: string }[] | null
  extra_emails?: { value: string; label?: string }[] | null
  cpf_cnpj?: string | null
  vendas?: { origem: string; valor: string }[] | null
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

function rowToContact(row: ContactRow & ContactExtras): Contact {
  const opt = (v: string | null | undefined) =>
    v === null || v === undefined || v === '' ? undefined : v
  return {
    id: row.id,
    tenant: row.tenant_id,
    name: row.name,
    email: opt(row.email),
    phone: opt(row.phone),
    type: opt(row.type),
    source: opt(row.source),
    document_type: opt(row.document_type),
    document_number: opt(row.document_number),
    sexo: opt(row.sexo),
    data_nascimento: opt(row.data_nascimento),
    estado_civil: opt(row.estado_civil),
    nacionalidade: opt(row.nacionalidade),
    profissao: opt(row.profissao),
    endereco: opt(row.endereco),
    numero: opt(row.numero),
    complemento: opt(row.complemento),
    bairro: opt(row.bairro),
    cidade: opt(row.cidade),
    estado: opt(row.estado),
    cep: opt(row.cep),
    extra_phones: row.extra_phones ?? undefined,
    extra_emails: row.extra_emails ?? undefined,
    cpf_cnpj: opt(row.cpf_cnpj),
    vendas: row.vendas ?? undefined,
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

type CashFlowEntryRow = {
  id: string
  tenant_id: string
  type: CashFlowType
  description: string
  category: CashFlowCategory
  amount: number
  status: CashFlowStatus
  due_date: string | null
  created_at: string
  updated_at: string
}

function rowToCashFlowEntry(row: CashFlowEntryRow): CashFlowEntry {
  return {
    id: row.id,
    tenant: row.tenant_id,
    type: row.type,
    description: row.description,
    category: row.category,
    amount: Number(row.amount),
    status: row.status,
    due_date: row.due_date ?? undefined,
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
    const payload: Record<string, unknown> = {
      tenant_id: data.tenant,
      name: data.name,
      email: data.email ?? null,
      phone: data.phone ?? null,
      type: data.type ?? null,
      source: data.source ?? null,
      document_type: data.document_type ?? null,
      document_number: data.document_number ?? null,
      sexo: data.sexo ?? null,
      data_nascimento: data.data_nascimento ?? null,
      estado_civil: data.estado_civil ?? null,
      nacionalidade: data.nacionalidade ?? null,
      profissao: data.profissao ?? null,
      endereco: data.endereco ?? null,
      numero: data.numero ?? null,
      complemento: data.complemento ?? null,
      bairro: data.bairro ?? null,
      cidade: data.cidade ?? null,
      estado: data.estado ?? null,
      cep: data.cep ?? null,
      extra_phones: data.extra_phones ?? [],
      extra_emails: data.extra_emails ?? [],
      cpf_cnpj: data.cpf_cnpj ?? null,
      vendas: data.vendas ?? [],
    }
    const res = await this.client.from('contacts').insert(payload).select('*').single()
    if (res.error) throw res.error
    return rowToContact(res.data as ContactRow & ContactExtras)
  }

  async updateContact(
    id: string,
    data: Partial<NewContact> & { tenant: string },
  ): Promise<Contact> {
    const payload: Record<string, unknown> = { tenant_id: data.tenant }
    for (const [key, value] of Object.entries(data)) {
      if (key === 'tenant') continue
      if (typeof value === 'string' && value.trim() === '') continue
      if (Array.isArray(value) && value.length === 0) continue
      payload[key] = value
    }
    const res = await this.client.from('contacts').update(payload).eq('id', id).select('*').single()
    if (res.error) throw res.error
    return rowToContact(res.data as ContactRow & ContactExtras)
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

  async listCashFlowEntries(options?: ListOptions): Promise<ListResult<CashFlowEntry>> {
    const { from, to } = pageParams(options)
    let q = this.client.from('cash_flow_entries').select('*', { count: 'exact' }).range(from, to)
    const order = toPostgrestOrder(options?.sort)
    if (order) q = q.order(order)
    const res = await q
    if (res.error) throw res.error
    return this.toListResult<CashFlowEntry>({
      data: (res.data ?? []).map(rowToCashFlowEntry),
      count: res.count,
    })
  }

  async getCashFlowEntry(id: string): Promise<CashFlowEntry> {
    const res = await this.client.from('cash_flow_entries').select('*').eq('id', id).single()
    if (res.error) throw res.error
    return rowToCashFlowEntry(res.data as CashFlowEntryRow)
  }

  async createCashFlowEntry(data: NewCashFlowEntry): Promise<CashFlowEntry> {
    const payload = {
      tenant_id: data.tenant,
      type: data.type,
      description: data.description,
      category: data.category,
      amount: data.amount,
      status: data.status,
      due_date: data.due_date ?? null,
    }
    const res = await this.client.from('cash_flow_entries').insert(payload).select('*').single()
    if (res.error) throw res.error
    return rowToCashFlowEntry(res.data as CashFlowEntryRow)
  }

  async updateCashFlowEntry(id: string, data: Partial<NewCashFlowEntry>): Promise<CashFlowEntry> {
    const payload: Record<string, unknown> = {}
    if (data.tenant !== undefined) payload.tenant_id = data.tenant
    if (data.type !== undefined) payload.type = data.type
    if (data.description !== undefined) payload.description = data.description
    if (data.category !== undefined) payload.category = data.category
    if (data.amount !== undefined) payload.amount = data.amount
    if (data.status !== undefined) payload.status = data.status
    if (data.due_date !== undefined) payload.due_date = data.due_date ?? null
    const res = await this.client
      .from('cash_flow_entries')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single()
    if (res.error) throw res.error
    return rowToCashFlowEntry(res.data as CashFlowEntryRow)
  }

  async deleteCashFlowEntry(id: string): Promise<void> {
    const res = await this.client.from('cash_flow_entries').delete().eq('id', id)
    if (res.error) throw res.error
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
    collection: 'contacts' | 'messages' | 'cash_flow_entries',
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
