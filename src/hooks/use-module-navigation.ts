import { useModuleSettings, type ModuleKey, type ModuleSettings } from '@/lib/crm/module-settings'

/**
 * Ligações entre módulos opcionais e itens de navegação: quando um módulo está
 * desligado, o item correspondente some do menu (e volta ao religar). Os
 * valores vêm da aba "Recursos" das Configurações, persistida por tenant.
 *
 * Pares (módulo → itens do menu hoje):
 *  - email_module       → "E-mail" (Colaboração).
 *  - connected_calendar → "Calendário" (Colaboração) e "Agendamento" (CRM).
 *  - zerlio_channels    → canais extras do Zerlio (não há itens próprios na
 *    sidebar ainda; entram junto com o Atendimento no WhatsApp).
 *  - whatsapp_service   → desligar também esconde itens que dependem da caixa
 *    de atendimento.
 *  - ai_service / voice_calls → sem item próprio no menu hoje.
 */

const NAV_HIDE_RULES: { module: ModuleKey; labels: string[] }[] = [
  { module: 'email_module', labels: ['E-mail'] },
  { module: 'connected_calendar', labels: ['Calendário', 'Agendamento'] },
]

export function hiddenNavLabels(settings: ModuleSettings): Set<string> {
  const hidden = new Set<string>()
  for (const rule of NAV_HIDE_RULES) {
    if (!settings[rule.module]) {
      for (const label of rule.labels) hidden.add(label)
    }
  }
  return hidden
}

/** Filtra uma lista de itens de navegação pelos módulos ligados. */
export function filterNavigationByModules<T extends { label: string }>(
  items: T[],
  settings: ModuleSettings,
): T[] {
  const hidden = hiddenNavLabels(settings)
  return items.filter((item) => !hidden.has(item.label))
}

/** Hook pronto para os componentes de navegação (sidebar/topbar). */
export function useModuleNavigation() {
  const { settings } = useModuleSettings()
  return { settings, hidden: hiddenNavLabels(settings), filter: filterNavigationByModules }
}
