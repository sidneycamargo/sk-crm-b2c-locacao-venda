import type { ServerResponse } from 'node:http'

export type Collection = 'contacts' | 'messages' | 'cash_flow_entries'
type Action = 'create' | 'update' | 'delete'

/** Hub de eventos em memória (SSE), isolado por tenant. Em multi-instância, troque por Redis pub/sub. */
const clients = new Map<string, Set<ServerResponse>>()

export function addClient(tenantId: string, res: ServerResponse): () => void {
  let set = clients.get(tenantId)
  if (!set) clients.set(tenantId, (set = new Set()))
  set.add(res)
  return () => {
    set!.delete(res)
    if (set!.size === 0) clients.delete(tenantId)
  }
}

export function emit(tenantId: string, collection: Collection, action: Action, id: string): void {
  const set = clients.get(tenantId)
  if (!set) return
  const payload = `event: change\ndata: ${JSON.stringify({ collection, action, id })}\n\n`
  for (const res of set) res.write(payload)
}

export function closeAll(): void {
  for (const set of clients.values()) for (const res of set) res.end()
  clients.clear()
}

export function pingAll(): void {
  for (const set of clients.values()) for (const res of set) res.write(': ping\n\n')
}
