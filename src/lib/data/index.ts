import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { ApiDataProvider } from './api-provider'
import { PocketBaseDataProvider } from './pocketbase-provider'
import { SupabaseDataProvider } from './supabase-provider'
import type { DataProviderContract } from './types'

export * from './types'

export type BackendProvider = 'pocketbase' | 'supabase' | 'api'

/**
 * Provedor selecionado pela variável de ambiente VITE_BACKEND_PROVIDER:
 *   - 'pocketbase' (padrão): comportamento atual, sem mudanças.
 *   - 'supabase': usa VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY.
 *   - 'api': backend próprio (pasta /server, MySQL ou PostgreSQL) em VITE_API_URL.
 */
export function getBackendProvider(): BackendProvider {
  const raw = (import.meta.env.VITE_BACKEND_PROVIDER ?? 'pocketbase').toLowerCase()
  if (raw === 'supabase') return 'supabase'
  if (raw === 'api') return 'api'
  return 'pocketbase'
}

let supabaseClient: SupabaseClient | null = null

/** Cria (uma única vez) o client Supabase a partir das variáveis de ambiente. */
export function getSupabaseClient(): SupabaseClient {
  if (!supabaseClient) {
    const url = import.meta.env.VITE_SUPABASE_URL
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
    if (!url || !anonKey) {
      throw new Error(
        'VITE_BACKEND_PROVIDER=supabase exige VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.',
      )
    }
    supabaseClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  }
  return supabaseClient
}

let dataProvider: DataProviderContract | null = null

/**
 * Repositório de dados do app. As telas/hooks importam esta função —
 * nunca o client PocketBase ou Supabase diretamente.
 */
export function getDataProvider(): DataProviderContract {
  if (!dataProvider) {
    const backend = getBackendProvider()
    dataProvider =
      backend === 'api'
        ? new ApiDataProvider()
        : backend === 'supabase'
          ? new SupabaseDataProvider(getSupabaseClient())
          : new PocketBaseDataProvider()
  }
  return dataProvider
}
