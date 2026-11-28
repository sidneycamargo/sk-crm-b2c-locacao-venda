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

export type NewContact = Omit<Contact, 'id' | 'created' | 'updated'>
export type NewMessage = Omit<Message, 'id' | 'created' | 'updated'>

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
  readonly provider: 'pocketbase' | 'supabase'

  listContacts(options?: ListOptions): Promise<ListResult<Contact>>
  getContact(id: string): Promise<Contact>
  createContact(data: NewContact): Promise<Contact>

  listMessages(options?: ListOptions): Promise<ListResult<Message>>
  createMessage(data: NewMessage): Promise<Message>

  listTenants(options?: ListOptions): Promise<ListResult<Tenant>>
  listRoles(options?: ListOptions): Promise<ListResult<Role>>

  subscribe(collection: 'contacts' | 'messages', callback: () => void): Promise<UnsubscribeFn>
}
