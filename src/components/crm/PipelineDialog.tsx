import { useState } from 'react'
import { Loader2, Pencil } from 'lucide-react'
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
import { useToast } from '@/hooks/use-toast'
import { createPipeline, renamePipeline, type DealPipeline } from '@/lib/crm/pipelines-service'

interface PipelineDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pipeline em renomeação; null = novo pipeline. */
  pipeline: DealPipeline | null
  tenantId: string
  onSaved: () => void
}

/**
 * Diálogo "Adicionar pipeline" (também usado para renomear): nome e flag de
 * padrão. Criação persiste no banco e o pipeline passa a aparecer no seletor
 * da tela de Negócios.
 */
export function PipelineDialog({
  open,
  onOpenChange,
  pipeline,
  tenantId,
  onSaved,
}: PipelineDialogProps) {
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)

  const handleOpen = (next: boolean) => {
    if (next) setName(pipeline?.name ?? '')
    onOpenChange(next)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim()) {
      toast({
        title: 'Atenção',
        description: 'O nome do pipeline é obrigatório.',
        variant: 'destructive',
      })
      return
    }
    setSaving(true)
    try {
      if (pipeline) {
        await renamePipeline(pipeline.id, name.trim())
        toast({ title: 'Pipeline renomeado' })
      } else {
        await createPipeline({ tenant: tenantId, name: name.trim(), sort: Date.now() % 100000 })
        toast({
          title: 'Pipeline criado',
          description: 'Ele já aparece no seletor da tela de Negócios.',
        })
      }
      onOpenChange(false)
      onSaved()
    } catch (err: any) {
      toast({ title: 'Erro ao salvar pipeline', description: err?.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{pipeline ? 'Renomear pipeline' : 'Adicionar pipeline'}</DialogTitle>
          <DialogDescription>
            {pipeline
              ? 'Altere o nome exibido do pipeline.'
              : 'Crie um novo túnel de vendas para organizar seus negócios.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="pipeline-name">Nome do pipeline</Label>
            <Input
              id="pipeline-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={255}
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />}
              {pipeline ? 'Salvar' : 'Adicionar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
