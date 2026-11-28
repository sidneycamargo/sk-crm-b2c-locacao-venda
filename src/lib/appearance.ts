/**
 * Camada de aparência (tema claro/escuro, cor de destaque e cores do kanban).
 *
 * Os valores são persistidos em dois lugares:
 *  - localStorage (leitura imediata, aplicada antes do primeiro paint);
 *  - coleção `appearance_settings` no backend (por usuário + tenant).
 */

export interface KanbanStageColor {
  id: string
  color: string
}

export type ThemeMode = 'light' | 'dark'

export interface AppearanceSettings {
  theme: ThemeMode
  accent: string
  kanbanStages: KanbanStageColor[]
}

export const APPEARANCE_STORAGE_KEY = 'crm-appearance-v1'

/** Fases do pipeline de negócios (CRM). Os ids são estáveis e usados como chave das cores. */
export const PIPELINE_STAGES: { id: string; title: string }[] = [
  { id: 'c1', title: 'Lead' },
  { id: 'c2', title: 'Contato Inicial' },
  { id: 'c3', title: 'Proposta' },
  { id: 'c4', title: 'Negociação' },
  { id: 'c5', title: 'Fechado/Ganhado' },
]

/** Cores padrão das fases — inspiradas na referência (azul, ciano, laranja). */
export const DEFAULT_KANBAN_STAGES: KanbanStageColor[] = [
  { id: 'c1', color: '#3B82F6' },
  { id: 'c2', color: '#0EA5E9' },
  { id: 'c3', color: '#06B6D4' },
  { id: 'c4', color: '#F59E0B' },
  { id: 'c5', color: '#22C55E' },
]

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: 'dark',
  accent: '#4A90D9',
  kanbanStages: DEFAULT_KANBAN_STAGES,
}

export const ACCENT_PRESETS = [
  { name: 'Azul', value: '#4A90D9' },
  { name: 'Ciano', value: '#06B6D4' },
  { name: 'Violeta', value: '#8B5CF6' },
  { name: 'Esmeralda', value: '#10B981' },
  { name: 'Âmbar', value: '#F59E0B' },
  { name: 'Rosa', value: '#EC4899' },
]

const HEX_RE = /^#?([0-9a-fA-F]{6})$/

export function isValidHex(value: string): boolean {
  return HEX_RE.test(value.trim())
}

export function normalizeHex(value: string): string {
  const m = HEX_RE.exec(value.trim())
  return m ? `#${m[1].toLowerCase()}` : DEFAULT_APPEARANCE.accent
}

/**
 * Converte um hex para os componentes HSL usados pelas variáveis CSS do
 * Tailwind/shadcn (--primary etc. são "H S% L%", sem a função hsl()).
 */
export function hexToHslComponents(hex: string): string {
  const m = HEX_RE.exec(hex.trim())
  if (!m) return '221.2 83.2% 53.3%'
  const int = parseInt(m[1], 16)
  const r = ((int >> 16) & 255) / 255
  const g = ((int >> 8) & 255) / 255
  const b = (int & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (d !== 0 && l > 0 && l < 1) {
    s = d / (1 - Math.abs(2 * l - 1))
    if (max === r) h = 60 * (((g - b) / d) % 6)
    else if (max === g) h = 60 * ((b - r) / d + 2)
    else h = 60 * ((r - g) / d + 4)
    if (h < 0) h += 360
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`
}

/** Cor do texto sobre a cor de destaque (garante contraste em tons claros). */
export function readableForeground(hex: string): string {
  const m = HEX_RE.exec(hex.trim())
  if (!m) return '210 40% 98%'
  const int = parseInt(m[1], 16)
  const r = (int >> 16) & 255
  const g = (int >> 8) & 255
  const b = int & 255
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.72 ? '222.2 47.4% 11.2%' : '210 40% 98%'
}

export function sanitizeAppearance(raw: unknown): AppearanceSettings {
  const value = (raw ?? {}) as Partial<AppearanceSettings>
  const theme: ThemeMode = value.theme === 'light' ? 'light' : 'dark'
  const accent = isValidHex(value.accent ?? '')
    ? normalizeHex(value.accent ?? '')
    : DEFAULT_APPEARANCE.accent
  const stageList = Array.isArray(value.kanbanStages) ? value.kanbanStages : []
  const byId = new Map(
    stageList
      .filter(
        (s): s is KanbanStageColor =>
          !!s && typeof s.id === 'string' && isValidHex(String(s.color)),
      )
      .map((s) => [s.id, normalizeHex(String(s.color))]),
  )
  const kanbanStages = PIPELINE_STAGES.map((stage) => ({
    id: stage.id,
    color:
      byId.get(stage.id) ??
      DEFAULT_KANBAN_STAGES.find((s) => s.id === stage.id)?.color ??
      '#3B82F6',
  }))
  return { theme, accent, kanbanStages }
}

/** Lê o que estiver salvo no localStorage (usado no boot, antes do React montar). */
export function readLocalAppearance(): AppearanceSettings {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY)
    return raw ? sanitizeAppearance(JSON.parse(raw)) : { ...DEFAULT_APPEARANCE }
  } catch {
    return { ...DEFAULT_APPEARANCE }
  }
}

/** Aplica tema + cor de destaque nas variáveis CSS do documento. */
export function applyAppearanceToDocument(settings: AppearanceSettings): void {
  const root = document.documentElement
  root.classList.toggle('dark', settings.theme === 'dark')
  root.style.colorScheme = settings.theme
  root.style.setProperty('--primary', hexToHslComponents(settings.accent))
  root.style.setProperty('--ring', hexToHslComponents(settings.accent))
  root.style.setProperty('--primary-foreground', readableForeground(settings.accent))
}

/** Cor de uma fase do kanban, com fallback para o padrão. */
export function stageColor(settings: AppearanceSettings, stageId: string): string {
  return (
    settings.kanbanStages.find((s) => s.id === stageId)?.color ??
    DEFAULT_KANBAN_STAGES.find((s) => s.id === stageId)?.color ??
    '#3B82F6'
  )
}
