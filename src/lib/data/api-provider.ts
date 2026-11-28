import { apiRequest, subscribeEvents } from '@/lib/api/client'
import type {
  CashFlowEntry,
  Contact,
  DataProviderContract,
  ListOptions,
  ListResult,
  Message,
  NewCashFlowEntry,
  NewContact,
  NewMessage,
  Role,
  Tenant,
  UnsubscribeFn,
} from './types'

/**
 * Implementação do contrato de dados sobre o backend REST próprio (/server),
 * que persiste em MySQL ou PostgreSQL. O isolamento por tenant e as permissões
 * são aplicados no servidor. `options.filter` (sintaxe PocketBase) não é
 * suportado: nenhuma tela o utiliza.
 */
export class ApiDataProvider implements DataProviderContract {
  readonly provider = 'api' as const

  private qs(options?: ListOptions, defaultPerPage = 100): string {
    const p = new URLSearchParams()
    p.set('page', String(options?.page ?? 1))
    p.set('perPage', String(options?.perPage ?? defaultPerPage))
    if (options?.sort) p.set('sort', options.sort)
    return `?${p.toString()}`
  }

  private list<T>(path: string, options?: ListOptions, perPage?: number) {
    return apiRequest<ListResult<T>>(`${path}${this.qs(options, perPage)}`)
  }

  listContacts(options?: ListOptions) {
    return this.list<Contact>('/api/contacts', options)
  }
  getContact(id: string) {
    return apiRequest<Contact>(`/api/contacts/${encodeURIComponent(id)}`)
  }
  createContact(data: NewContact) {
    return apiRequest<Contact>('/api/contacts', { method: 'POST', body: data })
  }

  listMessages(options?: ListOptions) {
    return this.list<Message>('/api/messages', options, 200)
  }
  createMessage(data: NewMessage) {
    return apiRequest<Message>('/api/messages', { method: 'POST', body: data })
  }

  listCashFlowEntries(options?: ListOptions) {
    return this.list<CashFlowEntry>('/api/cash-flow-entries', options, 500)
  }
  getCashFlowEntry(id: string) {
    return apiRequest<CashFlowEntry>(`/api/cash-flow-entries/${encodeURIComponent(id)}`)
  }
  createCashFlowEntry(data: NewCashFlowEntry) {
    return apiRequest<CashFlowEntry>('/api/cash-flow-entries', { method: 'POST', body: data })
  }
  updateCashFlowEntry(id: string, data: Partial<NewCashFlowEntry>) {
    return apiRequest<CashFlowEntry>(`/api/cash-flow-entries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: data,
    })
  }
  async deleteCashFlowEntry(id: string): Promise<void> {
    await apiRequest<void>(`/api/cash-flow-entries/${encodeURIComponent(id)}`, { method: 'DELETE' })
  }

  listTenants(options?: ListOptions) {
    return this.list<Tenant>('/api/tenants', options)
  }
  listRoles(options?: ListOptions) {
    return this.list<Role>('/api/roles', options)
  }

  async subscribe(
    collection: 'contacts' | 'messages' | 'cash_flow_entries',
    callback: () => void,
  ): Promise<UnsubscribeFn> {
    return subscribeEvents((e) => {
      if (e.collection === collection) callback()
    })
  }
}
