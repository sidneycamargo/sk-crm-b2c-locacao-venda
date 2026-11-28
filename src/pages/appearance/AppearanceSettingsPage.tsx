import { useMemo, useState } from 'react'
import { Kanban, List } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAppearance } from '@/hooks/use-appearance'
import { useToast } from '@/hooks/use-toast'
import {
  ACCENT_PRESETS,
  DEFAULT_APPEARANCE,
  DEFAULT_KANBAN_STAGES,
  PIPELINE_STAGES,
  isValidHex,
  normalizeHex,
  type KanbanStageColor,
  type ThemeMode,
} from '@/lib/appearance'

/**
 * Configurações de Aparência: tema claro/escuro, cor de destaque e cores das
 * fases do kanban. Persistido por usuário no backend (coleção
 * appearance_settings) e no localStorage.
 */
export function AppearanceSettingsPage() {
  const { settings, save, saving } = useAppearance()
  const { toast } = useToast()
  const [draft, setDraft] = useState(settings)

  const setTheme = (mode: ThemeMode) => setDraft((d) => ({ ...d, theme: mode }))
  const setAccent = (accent: string) => setDraft((d) => ({ ...d, accent }))
  const setStageColor = (id: string, color: string) =>
    setDraft((d) => ({
      ...d,
      kanbanStages: d.kanbanStages.map((s: KanbanStageColor) =>
        s.id === id ? { ...s, color } : s,
      ),
    }))

  const handleSave = async () => {
    const invalid = draft.kanbanStages.some((s) => !isValidHex(s.color))
    if (invalid) {
      toast({
        title: 'Cor inválida',
        description: 'Use o formato #RRGGBB.',
        variant: 'destructive',
      })
      return
    }
    await save({
      ...draft,
      kanbanStages: draft.kanbanStages.map((s) => ({ ...s, color: normalizeHex(s.color) })),
    })
    toast({
      title: 'Aparência salva',
      description: 'As preferências foram aplicadas em todo o sistema.',
    })
  }

  const handleReset = () => {
    setDraft({ ...DEFAULT_APPEARANCE, kanbanStages: [...DEFAULT_KANBAN_STAGES] })
    void save({ ...DEFAULT_APPEARANCE, kanbanStages: [...DEFAULT_KANBAN_STAGES] })
    toast({ title: 'Aparência restaurada ao padrão' })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 animate-fade-in">
      <h1 className="text-2xl font-bold text-foreground">Aparência</h1>

      <Card>
        <CardHeader>
          <CardTitle>Tema</CardTitle>
          <CardDescription>
            Escolha entre tema claro e escuro. Aplicado em todas as telas.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-3">
          <Switch
            id="theme-mode"
            checked={draft.theme === 'dark'}
            onCheckedChange={(v) => setTheme(v ? 'dark' : 'light')}
          />
          <Label htmlFor="theme-mode">{draft.theme === 'dark' ? 'Escuro' : 'Claro'}</Label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cor de destaque</CardTitle>
          <CardDescription>Usada em botões, links e destaques em todo o sistema.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {ACCENT_PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setAccent(p.value)}
                aria-label={`Selecionar cor ${p.name}`}
                aria-pressed={draft.accent === p.value}
                className="h-9 w-9 rounded-full border-2 shadow-sm transition-transform hover:scale-105 motion-reduce:transition-none"
                style={{
                  backgroundColor: p.value,
                  borderColor: draft.accent === p.value ? '#fff' : 'transparent',
                }}
              />
            ))}
            <input
              type="color"
              value={draft.accent}
              onChange={(e) => setAccent(e.target.value)}
              aria-label="Cor de destaque personalizada"
              className="h-9 w-12 cursor-pointer rounded border"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="accent-hex" className="sr-only">
              Cor de destaque em hex
            </Label>
            <input
              id="accent-hex"
              type="text"
              value={draft.accent}
              onChange={(e) => setAccent(e.target.value)}
              maxLength={7}
              className="w-28 rounded-md border bg-background px-2 py-1 text-sm"
            />
            <span className="text-xs text-muted-foreground">Formato #RRGGBB</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cores das fases do Kanban</CardTitle>
          <CardDescription>Cada fase do pipeline de negócios tem sua própria cor.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {PIPELINE_STAGES.map((stage) => {
            const current = draft.kanbanStages.find((s) => s.id === stage.id)
            return (
              <div key={stage.id} className="flex items-center gap-3">
                <span
                  className="h-6 w-14 rounded-full border"
                  style={{ backgroundColor: current?.color }}
                />
                <Label htmlFor={`stage-${stage.id}`} className="flex-1 cursor-pointer text-sm">
                  {stage.title}
                </Label>
                <input
                  type="color"
                  value={current?.color ?? '#3B82F6'}
                  onChange={(e) => setStageColor(stage.id, e.target.value)}
                  aria-label={`Cor da fase ${stage.title}`}
                  className="h-8 w-12 cursor-pointer rounded border"
                />
                <input
                  id={`stage-${stage.id}`}
                  type="text"
                  value={current?.color ?? ''}
                  onChange={(e) => setStageColor(stage.id, e.target.value)}
                  maxLength={7}
                  className="w-24 rounded-md border bg-background px-2 py-1 text-sm"
                />
              </div>
            )
          })}
        </CardContent>
      </Card>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {saving ? 'Salvando…' : 'Salvar aparência'}
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
        >
          Restaurar padrão
        </button>
        <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Kanban className="h-3 w-3" /> <List className="h-3 w-3" /> salvo por usuário
        </span>
      </div>
    </div>
  )
}
