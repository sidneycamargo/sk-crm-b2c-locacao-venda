import { useCallback, useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { getBackendProvider } from '@/lib/data'
import { apiRequest, tokenStore } from '@/lib/api/client'
import {
  applyAppearanceToDocument,
  readLocalAppearance,
  sanitizeAppearance,
  type AppearanceSettings,
} from '@/lib/appearance'

/**
 * Estado global de aparência: lê o localStorage no boot e sincroniza com a
 * coleção `appearance_settings` no backend (um registro por usuário).
 */

let cached: AppearanceSettings | null = null

/** Aplica as preferências salvas no documento (chamado no boot do App). */
export function useAppearanceBoot() {
  const [settings] = useState<AppearanceSettings>(() => cached ?? readLocalAppearance())
  useEffect(() => {
    applyAppearanceToDocument(settings)
  }, [settings])
}

export function useAppearance() {
  const [settings, setSettings] = useState<AppearanceSettings>(cached ?? readLocalAppearance())
  const [saving, setSaving] = useState(false)

  // Aplica no documento e persiste localmente em toda mudança.
  useEffect(() => {
    applyAppearanceToDocument(settings)
    cached = settings
    try {
      localStorage.setItem('crm-appearance-v1', JSON.stringify(settings))
    } catch {
      // localStorage indisponível (ex.: modo privado) — segue sem persistir localmente.
    }
  }, [settings])

  // Ao autenticar, sobrepõe com o que estiver salvo no backend.
  useEffect(() => {
    if (getBackendProvider() === 'api') {
      if (!tokenStore.get()) return
      let active = true
      apiRequest<{ theme: string; accent: string; kanban_stages: unknown }>('/api/appearance')
        .then((r) => {
          if (!active) return
          const remote = sanitizeAppearance({
            theme: r.theme,
            accent: r.accent,
            kanbanStages: r.kanban_stages,
          })
          cached = remote
          setSettings(remote)
          applyAppearanceToDocument(remote)
        })
        .catch(() => {
          // sem registro ainda — mantém o local
        })
      return () => {
        active = false
      }
    }
    if (getBackendProvider() !== 'pocketbase' || !pb.authStore.isValid) return
    let active = true
    const userId = pb.authStore.record?.id
    pb.collection('appearance_settings')
      .getFirstListItem(`user = "${userId}"`)
      .then((record) => {
        if (!active) return
        const remote = sanitizeAppearance({
          theme: record.theme,
          accent: record.accent,
          kanbanStages: record.kanban_stages,
        })
        cached = remote
        setSettings(remote)
        applyAppearanceToDocument(remote)
      })
      .catch(() => {
        // sem registro ainda — mantém o local
      })
    return () => {
      active = false
    }
  }, [])

  /** Salva no backend (quando autenticado) e aplica imediatamente. */
  const save = useCallback(async (next: AppearanceSettings) => {
    const clean = sanitizeAppearance(next)
    cached = clean
    setSettings(clean)
    if (getBackendProvider() === 'api') {
      if (!tokenStore.get()) return
      setSaving(true)
      try {
        await apiRequest('/api/appearance', {
          method: 'PUT',
          body: { theme: clean.theme, accent: clean.accent, kanban_stages: clean.kanbanStages },
        })
      } catch {
        // falha ao salvar no backend: mantém o local
      } finally {
        setSaving(false)
      }
      return
    }
    if (getBackendProvider() !== 'pocketbase' || !pb.authStore.isValid) return
    setSaving(true)
    try {
      const userId = pb.authStore.record?.id
      const existing = await pb
        .collection('appearance_settings')
        .getFirstListItem<{ id: string }>(`user = "${userId}"`)
        .catch(() => null)
      const payload = {
        user: userId,
        theme: clean.theme,
        accent: clean.accent,
        kanban_stages: clean.kanbanStages,
      }
      if (existing) await pb.collection('appearance_settings').update(existing.id, payload)
      else await pb.collection('appearance_settings').create(payload)
    } catch {
      // falha ao salvar no backend: mantém o local (o usuário pode tentar de novo)
    } finally {
      setSaving(false)
    }
  }, [])

  /** Alternância rápida de tema (topbar). */
  const toggleTheme = useCallback(() => {
    void save({ ...settings, theme: settings.theme === 'dark' ? 'light' : 'dark' })
  }, [settings, save])

  return { settings, save, toggleTheme, saving }
}
