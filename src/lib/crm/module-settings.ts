import pb from '@/lib/pocketbase/client'
import { useCallback, useEffect, useState } from 'react'

/**
 * Módulos opcionais do CRM (aba "Recursos" das Configurações). Cada flag é um
 * interruptor salvo por tenant na coleção `module_settings` no PocketBase;
 * desligar um módulo esconde seu item do menu de navegação.
 */

export type ModuleKey =
  | 'whatsapp_service'
  | 'ai_service'
  | 'zerlio_channels'
  | 'email_module'
  | 'connected_calendar'
  | 'voice_calls'

export type ModuleSettings = Record<ModuleKey, boolean>

/** Padrões da aba Recursos (a imagem de referência do Bitrix24). */
export const DEFAULT_MODULE_SETTINGS: ModuleSettings = {
  whatsapp_service: true,
  ai_service: true,
  zerlio_channels: false,
  email_module: true,
  connected_calendar: false,
  voice_calls: false,
}

let cached: ModuleSettings | null = null
let loadedForTenant: string | null = null

function sanitize(raw: unknown): ModuleSettings {
  const record = (raw ?? {}) as Record<string, unknown>
  const out = { ...DEFAULT_MODULE_SETTINGS }
  for (const key of Object.keys(DEFAULT_MODULE_SETTINGS) as ModuleKey[]) {
    if (typeof record[key] === 'boolean') out[key] = record[key] as boolean
  }
  return out
}

/** Lê as configurações em cache (sem I/O); defaults quando nada foi carregado. */
export function getCachedModuleSettings(): ModuleSettings {
  return cached ?? { ...DEFAULT_MODULE_SETTINGS }
}

export function useModuleSettings() {
  const [settings, setSettings] = useState<ModuleSettings>(
    () => cached ?? { ...DEFAULT_MODULE_SETTINGS },
  )
  const [loading, setLoading] = useState(!cached)

  useEffect(() => {
    if (cached && loadedForTenant) return // já carregado nesta sessão
    if (!pb.authStore.isValid) {
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    const tenantId = String(pb.authStore.record?.tenant ?? '')
    pb.collection('module_settings')
      .getFirstListItem(`tenant = "${tenantId}"`)
      .then((record) => {
        if (!active) return
        cached = sanitize(record)
        loadedForTenant = tenantId
        setSettings(cached)
      })
      .catch(() => {
        // Sem registro ainda: mantém os defaults (não cria nada na leitura).
        if (!active) return
        cached = { ...DEFAULT_MODULE_SETTINGS }
        loadedForTenant = tenantId
        setSettings(cached)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  /** Salva o valor dos interruptores (apenas admin pode, via regra da coleção). */
  const save = useCallback(async (next: ModuleSettings) => {
    cached = next
    setSettings(next)
    if (!pb.authStore.isValid) return
    const tenantId = String(pb.authStore.record?.tenant ?? '')
    const payload = { tenant: tenantId, ...next }
    const existing = await pb
      .collection('module_settings')
      .getFirstListItem<{ id: string }>(`tenant = "${tenantId}"`)
      .catch(() => null)
    if (existing) await pb.collection('module_settings').update(existing.id, payload)
    else await pb.collection('module_settings').create(payload)
  }, [])

  /** Alternância otimista de um módulo; reverte em caso de falha ao salvar. */
  const toggle = useCallback(
    async (key: ModuleKey) => {
      const previous = settings
      const next = { ...settings, [key]: !settings[key] }
      setSettings(next)
      try {
        await save(next)
      } catch {
        setSettings(previous)
        throw new Error('Não foi possível salvar a preferência do módulo.')
      }
    },
    [settings, save],
  )

  return { settings, toggle, save, loading }
}
