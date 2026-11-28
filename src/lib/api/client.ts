/**
 * Cliente HTTP do backend próprio (pasta /server — MySQL ou PostgreSQL).
 * Usado quando VITE_BACKEND_PROVIDER=api. O token JWT fica no localStorage.
 */

const TOKEN_KEY = 'crm-api-token'

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(/\/$/, '')

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

/** Mesmo formato do ClientResponseError do PocketBase: response.data[campo].message. */
export class ApiError extends Error {
  status: number
  response: { data: Record<string, { code: string; message: string }> }
  constructor(status: number, message: string, data: ApiError['response']['data'] = {}) {
    super(message)
    this.status = status
    this.response = { data }
  }
}

type Listener = () => void
const unauthorizedListeners = new Set<Listener>()
/** Chamado quando o servidor responde 401 com uma sessão ativa (token expirado/revogado). */
export const onUnauthorized = (fn: Listener) => {
  unauthorizedListeners.add(fn)
  return () => unauthorizedListeners.delete(fn)
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const token = tokenStore.get()
  const headers: Record<string, string> = {}
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (token && options.auth !== false) headers.Authorization = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor.')
  }

  if (res.status === 204) return undefined as T
  const payload = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && token && options.auth !== false) expireSession()
    throw new ApiError(res.status, payload?.message ?? res.statusText, payload?.data ?? {})
  }
  return payload as T
}

export interface ChangeEvent {
  collection: string
  action: string
  id: string
}

const eventListeners = new Set<(e: ChangeEvent) => void>()
let stream: AbortController | null = null

function expireSession() {
  tokenStore.clear()
  unauthorizedListeners.forEach((fn) => fn())
}

async function runStream(signal: AbortSignal) {
  while (!signal.aborted) {
    try {
      const token = tokenStore.get()
      if (token) {
        const res = await fetch(`${API_URL}/api/events`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
          signal,
        })
        if (res.status === 401 && token === tokenStore.get()) expireSession()
        if (!res.ok || !res.body) throw new Error(String(res.status))
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
        let buffer = ''
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += value
          let idx: number
          while ((idx = buffer.indexOf('\n\n')) >= 0) {
            const block = buffer.slice(0, idx)
            buffer = buffer.slice(idx + 2)
            const data = block.split('\n').find((l) => l.startsWith('data: '))
            if (!data) continue
            try {
              const event = JSON.parse(data.slice(6)) as ChangeEvent
              eventListeners.forEach((fn) => fn(event))
            } catch {
              // evento malformado: ignora
            }
          }
        }
      }
    } catch {
      // queda de rede ou cancelamento: o laço decide se reconecta
    }
    if (!signal.aborted) await new Promise((r) => setTimeout(r, 3000)) // backoff
  }
}

/**
 * Eventos de mudança do tenant (SSE). Todos os assinantes compartilham UMA conexão
 * (HTTP/1.1 limita o navegador a 6 por origem). Usa fetch, e não EventSource, para
 * enviar o header Authorization sem expor o token na URL.
 */
export function subscribeEvents(onChange: (e: ChangeEvent) => void) {
  eventListeners.add(onChange)
  if (!stream) {
    stream = new AbortController()
    void runStream(stream.signal)
  }
  return () => {
    eventListeners.delete(onChange)
    if (eventListeners.size === 0) {
      stream?.abort()
      stream = null
    }
  }
}
