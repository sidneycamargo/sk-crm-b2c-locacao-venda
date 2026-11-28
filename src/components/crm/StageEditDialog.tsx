import { useEffect, useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import {
  STAGE_COLOR_PRESETS,
  createStage,
  nextStageSort,
  updateStage,
  type DealStage,
  type StageKind,
} from '@/lib/crm/pipelines-service'

const KIND_OPTIONS: { value: StageKind; label: string }[] = [
  { value: 'progress', label: 'Em andamento' },
  { value: 'success', label: 'Bem sucedido' },
  { value: 'failure', label: 'Falha' },
]

interface StageEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Fase em edição; null = nova fase. */
  stage: DealStage | null
  pipelineId: string
  tenantId: string
  /** Fases atuais (para calcular a ordem da nova fase). */
  stages: DealStage[]
  onSaved: () => void
}

/**
 * Diálogo de criar/editar fase do pipeline: nome, cor (paleta + seletor) e
 * tipo (andamento / bem-sucedido / falha).
 */
export function StageEditDialog({
  open,
  onOpenChange,
  stage,
  pipelineId,
  tenantId,
  stages,
  onSaved,
}: StageEditDialogProps) {
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [color, setColor] = useState(STAGE_COLOR_PRESETS[0])
  const [kind, setKind] = useState<StageKind>('progress')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(stage?.name ?? '')
    setColor(stage?.color ?? STAGE_COLOR_PRESETS[0])
    setKind(stage?.kind ?? 'progress')
  }, [open, stage])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim()) {
      toast({
        title: 'Atenção',
        description: 'O nome da fase é obrigatório.',
        variant: 'destructive',
      })
      return
    }
    setSaving(true)
    try {
      if (stage) {
        await updateStage(stage.id, { name: name.trim(), color, kind })
        toast({ title: 'Fase atualizada' })
      } else {
        await createStage({
          tenant: tenantId,
          pipeline: pipelineId,
          name: name.trim(),
          color,
          kind,
          sort: nextStageSort(stages, kind),
        })
        toast({ title: 'Fase adicionada' })
      }
      onOpenChange(false)
      onSaved()
    } catch (err: any) {
      toast({ title: 'Erro ao salvar fase', description: err?.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{stage ? 'Editar fase' : 'Nova fase'}</DialogTitle>
          <DialogDescription>
            Defina o nome, a cor e o grupo da fase no funil de vendas.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4" autoComplete="off">
          <div className="grid gap-2">
            <Label htmlFor="stage-name">Nome da fase</Label>
            <Input
              id="stage-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={255}
              autoComplete="off"
            />
          </div>
          <div className="grid gap-2">
            <Label>Cor</Label>
            <div className="flex flex-wrap items-center gap-2">
              {STAGE_COLOR_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Selecionar cor ${c}`}
                  aria-pressed={color === c}
                  onClick={() => setColor(c)}
                  className={
                    'h-7 w-7 rounded-full border-2 transition-transform hover:scale-110 motion-reduce:transition-none ' +
                    (color === c
                      ? 'border-foreground ring-2 ring-ring ring-offset-1'
                      : 'border-transparent')
                  }
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                aria-label="Cor personalizada da fase"
                className="h-7 w-10 cursor-pointer rounded border"
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="stage-kind">Grupo da fase</Label>
            <Select value={kind} onValueChange={(v) => setKind(v as StageKind)}>
              <SelectTrigger id="stage-kind">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {KIND_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />}
              {stage ? 'Salvar' : 'Adicionar'}
            </Button>
          </DialogFooter>
        </form>
        {stage && (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={async () => {
              setSaving(true)
              try {
                await import('@/lib/crm/pipelines-service').then((m) => m.deleteStage(stage.id))
                toast({ title: 'Fase excluída' })
                onOpenChange(false)
                onSaved()
              } catch (err: any) {
                toast({
                  title: 'Erro ao excluir fase',
                  description: err?.message,
                  variant: 'destructive',
                })
              } finally {
                setSaving(false)
              }
            }}
          >
            <Trash2 className="mr-1 h-4 w-4" /> Excluir fase
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Botão "+ adicionar fase" (rodapé de grupo na tela de gestão). */
export function AddStageButton({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onClick}>
      <Plus className="h-3.5 w-3.5" /> Fase
    </Button>
  )
}
