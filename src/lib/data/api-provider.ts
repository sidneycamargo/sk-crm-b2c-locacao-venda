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
    return this.list<Contact>('/backend/v1/contacts', options)
  }
  getContact(id: string) {
    return apiRequest<Contact>(`/backend/v1/contacts/${encodeURIComponent(id)}`)
  }
  createContact(data: NewContact) {
    return apiRequest<Contact>('/backend/v1/contacts', { method: 'POST', body: data })
  }
  updateContact(id: string, data: Partial<NewContact> & { tenant: string }) {
    return apiRequest<Contact>(`/backend/v1/contacts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: data,
    })
  }

  listMessages(options?: ListOptions) {
    return this.list<Message>('/backend/v1/messages', options, 200)
  }
  createMessage(data: NewMessage) {
    return apiRequest<Message>('/backend/v1/messages', { method: 'POST', body: data })
  }

  listCashFlowEntries(options?: ListOptions) {
    return this.list<CashFlowEntry>('/backend/v1/cash-flow-entries', options, 500)
  }
  getCashFlowEntry(id: string) {
    return apiRequest<CashFlowEntry>(`/backend/v1/cash-flow-entries/${encodeURIComponent(id)}`)
  }
  createCashFlowEntry(data: NewCashFlowEntry) {
    return apiRequest<CashFlowEntry>('/backend/v1/cash-flow-entries', {
      method: 'POST',
      body: data,
    })
  }
  updateCashFlowEntry(id: string, data: Partial<NewCashFlowEntry>) {
    return apiRequest<CashFlowEntry>(`/backend/v1/cash-flow-entries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: data,
    })
  }
  async deleteCashFlowEntry(id: string): Promise<void> {
    await apiRequest<void>(`/backend/v1/cash-flow-entries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  }

  listTenants(options?: ListOptions) {
    return this.list<Tenant>('/backend/v1/tenants', options)
  }
  listRoles(options?: ListOptions) {
    return this.list<Role>('/backend/v1/roles', options)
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
