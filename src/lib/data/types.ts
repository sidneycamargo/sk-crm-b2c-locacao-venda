/**
 * Camada de abstração de acesso a dados — tipos compartilhados.
 *
 * Tanto a implementação PocketBase (atual) quanto a Supabase (nova) retornam
 * estes tipos, independentemente do backend selecionado via
 * VITE_BACKEND_PROVIDER.
 */

export interface Tenant {
  id: string
  name: string
  slug: string
  active: boolean
  created: string
  updated: string
}

export interface Role {
  id: string
  tenant: string
  name: string
  permissions?: unknown
  created: string
  updated: string
}

export interface UserProfile {
  id: string
  email: string
  name: string
  avatar?: string
  tenant?: string
  role?: string
  created: string
  updated: string
}

export interface Contact {
  id: string
  tenant: string
  name: string
  email?: string
  phone?: string
  type?: string
  source?: string
  /** Telefone/e-mail principal já vem em phone/email; os extras são listas. */
  extra_phones?: { value: string; label?: string }[]
  extra_emails?: { value: string; label?: string }[]
  cpf_cnpj?: string
  vendas?: { origem: string; valor: string }[]
  document_type?: string
  document_number?: string
  sexo?: string
  data_nascimento?: string
  estado_civil?: string
  nacionalidade?: string
  profissao?: string
  endereco?: string
  numero?: string
  complemento?: string
  bairro?: string
  cidade?: string
  estado?: string
  cep?: string
  created_by?: string
  updated_by?: string
  deleted?: boolean
  deleted_by?: string
  deleted_at?: string
  created: string
  updated: string
}

export type MessagePlatform = 'whatsapp' | 'facebook' | 'instagram'
export type MessageDirection = 'inbound' | 'outbound'

export interface Message {
  id: string
  tenant: string
  contact?: string
  content: string
  platform: MessagePlatform
  direction: MessageDirection
  created: string
  updated: string
}

export type CashFlowType = 'entrada' | 'saida'
export type CashFlowStatus = 'pago' | 'pendente'
export type CashFlowCategory =
  | 'aluguel_recebido'
  | 'venda_imovel'
  | 'sinal_locacao'
  | 'manutencao'
  | 'comissao'
  | 'impostos'
  | 'despesas_administrativas'
  | 'outras'

export interface CashFlowEntry {
  id: string
  tenant: string
  type: CashFlowType
  description: string
  category: CashFlowCategory
  amount: number
  status: CashFlowStatus
  due_date?: string
  created: string
  updated: string
}

export type NewContact = Omit<Contact, 'id' | 'created' | 'updated'>
export type NewMessage = Omit<Message, 'id' | 'created' | 'updated'>
export type NewCashFlowEntry = Omit<CashFlowEntry, 'id' | 'created' | 'updated'>

export interface ListOptions {
  page?: number
  perPage?: number
  sort?: string // ex.: '-created', 'created'
  filter?: string // ex.: "name ~ 'maria' && tenant = 'abc'"
}

export interface ListResult<T> {
  items: T[]
  totalItems: number
  page: number
  perPage: number
}

/** Subscrição realtime: chamar unsubscribe() ao desmontar. */
export interface UnsubscribeFn {
  (): Promise<void> | void
}

/**
 * Contrato de repositório de negócio (contatos/mensagens/tenants/roles).
 * A autenticação tem contrato próprio em AuthProviderContract.
 */
export interface DataProviderContract {
  readonly provider: 'pocketbase' | 'supabase' | 'api'

  listContacts(options?: ListOptions): Promise<ListResult<Contact>>
  getContact(id: string): Promise<Contact>
  createContact(data: NewContact): Promise<Contact>
  updateContact(id: string, data: Partial<NewContact> & { tenant: string }): Promise<Contact>

  listMessages(options?: ListOptions): Promise<ListResult<Message>>
  createMessage(data: NewMessage): Promise<Message>

  listCashFlowEntries(options?: ListOptions): Promise<ListResult<CashFlowEntry>>
  getCashFlowEntry(id: string): Promise<CashFlowEntry>
  createCashFlowEntry(data: NewCashFlowEntry): Promise<CashFlowEntry>
  updateCashFlowEntry(id: string, data: Partial<NewCashFlowEntry>): Promise<CashFlowEntry>
  deleteCashFlowEntry(id: string): Promise<void>

  listTenants(options?: ListOptions): Promise<ListResult<Tenant>>
  listRoles(options?: ListOptions): Promise<ListResult<Role>>

  subscribe(
    collection: 'contacts' | 'messages' | 'cash_flow_entries',
    callback: () => void,
  ): Promise<UnsubscribeFn>
}
