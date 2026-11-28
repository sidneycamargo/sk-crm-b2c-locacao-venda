import pb from '@/lib/pocketbase/client'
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
 * Implementação PocketBase do contrato de dados.
 * Mantém o comportamento atual do app (coleções: contacts, messages, tenants, roles).
 */
export class PocketBaseDataProvider implements DataProviderContract {
  readonly provider = 'pocketbase' as const

  private toListOptions(options?: ListOptions) {
    return {
      sort: options?.sort,
      filter: options?.filter,
    }
  }

  async listContacts(options?: ListOptions): Promise<ListResult<Contact>> {
    const res = await pb
      .collection('contacts')
      .getList<Contact>(options?.page ?? 1, options?.perPage ?? 100, this.toListOptions(options))
    return {
      items: res.items,
      totalItems: res.totalItems,
      page: res.page,
      perPage: res.perPage,
    }
  }

  async getContact(id: string): Promise<Contact> {
    return pb.collection('contacts').getOne<Contact>(id)
  }

  async createContact(data: NewContact): Promise<Contact> {
    return pb.collection('contacts').create<Contact>(data)
  }

  async listMessages(options?: ListOptions): Promise<ListResult<Message>> {
    const res = await pb
      .collection('messages')
      .getList<Message>(options?.page ?? 1, options?.perPage ?? 200, this.toListOptions(options))
    return {
      items: res.items,
      totalItems: res.totalItems,
      page: res.page,
      perPage: res.perPage,
    }
  }

  async createMessage(data: NewMessage): Promise<Message> {
    return pb.collection('messages').create<Message>(data)
  }

  async listCashFlowEntries(options?: ListOptions): Promise<ListResult<CashFlowEntry>> {
    const res = await pb
      .collection('cash_flow_entries')
      .getList<CashFlowEntry>(
        options?.page ?? 1,
        options?.perPage ?? 500,
        this.toListOptions(options),
      )
    return {
      items: res.items,
      totalItems: res.totalItems,
      page: res.page,
      perPage: res.perPage,
    }
  }

  async getCashFlowEntry(id: string): Promise<CashFlowEntry> {
    return pb.collection('cash_flow_entries').getOne<CashFlowEntry>(id)
  }

  async createCashFlowEntry(data: NewCashFlowEntry): Promise<CashFlowEntry> {
    return pb.collection('cash_flow_entries').create<CashFlowEntry>(data)
  }

  async updateCashFlowEntry(id: string, data: Partial<NewCashFlowEntry>): Promise<CashFlowEntry> {
    return pb.collection('cash_flow_entries').update<CashFlowEntry>(id, data)
  }

  async deleteCashFlowEntry(id: string): Promise<void> {
    await pb.collection('cash_flow_entries').delete(id)
  }

  async listTenants(options?: ListOptions): Promise<ListResult<Tenant>> {
    const res = await pb
      .collection('tenants')
      .getList<Tenant>(options?.page ?? 1, options?.perPage ?? 100, this.toListOptions(options))
    return {
      items: res.items,
      totalItems: res.totalItems,
      page: res.page,
      perPage: res.perPage,
    }
  }

  async listRoles(options?: ListOptions): Promise<ListResult<Role>> {
    const res = await pb
      .collection('roles')
      .getList<Role>(options?.page ?? 1, options?.perPage ?? 100, this.toListOptions(options))
    return {
      items: res.items,
      totalItems: res.totalItems,
      page: res.page,
      perPage: res.perPage,
    }
  }

  async subscribe(
    collection: 'contacts' | 'messages' | 'cash_flow_entries',
    callback: () => void,
  ): Promise<UnsubscribeFn> {
    const fn = await pb.collection(collection).subscribe('*', () => callback())
    return fn
  }
}
