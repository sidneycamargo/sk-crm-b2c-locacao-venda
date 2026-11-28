import { useCallback, useEffect, useState } from 'react'
import {
  CircleHelp,
  ChevronDown,
  GripVertical,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import { StageEditDialog } from '@/components/crm/StageEditDialog'
import { PipelineDialog } from '@/components/crm/PipelineDialog'
import { StageGroupLabel, StagePill } from '@/components/crm/StagePill'
import {
  deletePipeline,
  listPipelinesWithStages,
  STAGE_KIND_LABELS,
  type DealPipeline,
  type DealStage,
  type PipelineWithStages,
  type StageKind,
} from '@/lib/crm/pipelines-service'

const KIND_ORDER: StageKind[] = ['progress', 'success', 'failure']

/** Pílula fantasma (pipeline vazio / segunda linha do layout de referência). */
function GhostPill() {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex h-7 min-w-24 items-center rounded-l-full rounded-r-md bg-muted px-3 shadow-inner"
    >
      <span className="h-2 w-16 rounded bg-background/80" />
    </span>
  )
}

interface PipelinesModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Modal "Pipelines e túneis de vendas: negócios" — abre sobre a tela de
 * Negócios (como no Bitrix24, onde essa gestão é um overlay e não uma página).
 * Conteúdo: cartões de pipeline com alça de arrastar, links de automação e
 * faixa de fases em pílulas seta agrupadas por EM ANDAMENTO / BEM SUCEDIDO /
 * FALHA, com o balão "TÚNEL". Fechamento pelo X vermelho no canto superior
 * direito (ou Escape).
 */
export function PipelinesModal({ open, onOpenChange }: PipelinesModalProps) {
  const { user } = useAuth()
  const { toast } = useToast()
  const tenantId = user?.tenant ?? ''
  const [rows, setRows] = useState<PipelineWithStages[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [pipelineDialog, setPipelineDialog] = useState<{
    open: boolean
    pipeline: DealPipeline | null
  }>({ open: false, pipeline: null })
  const [stageDialog, setStageDialog] = useState<{
    open: boolean
    pipeline: DealPipeline | null
    stage: DealStage | null
  }>({ open: false, pipeline: null, stage: null })
  const [pendingDelete, setPendingDelete] = useState<DealPipeline | null>(null)
  const [busy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    if (!tenantId) return
    try {
      setRows(await listPipelinesWithStages(tenantId))
      setLoadError(null)
    } catch (err: any) {
      setLoadError(err?.message || 'Não foi possível carregar os pipelines.')
    } finally {
      setLoading(false)
    }
  }, [tenantId])

  useEffect(() => {
    if (!open) return
    setLoading(rows.length === 0)
    void reload()
    // Recarrega sempre que o modal é reaberto (dados podem ter mudado).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reload])

  const confirmDelete = async () => {
    const target = pendingDelete
    setPendingDelete(null)
    if (!target) return
    setBusy(true)
    try {
      await deletePipeline(target.id)
      toast({ title: 'Pipeline excluído' })
      await reload()
    } catch (err: any) {
      toast({
        title: 'Erro ao excluir pipeline',
        description: err?.message,
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  const openAddStage = (pipeline: DealPipeline, stage: DealStage | null) =>
    setStageDialog({ open: true, pipeline, stage })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Botão de fechar padrão do Dialog oculto — usamos o X vermelho abaixo. */}
      <DialogContent
        className="max-w-6xl gap-0 overflow-hidden p-0 [&>button]:hidden"
        aria-busy={busy}
      >
        <div className="max-h-[calc(100dvh-6rem)] overflow-y-auto p-6 custom-scrollbar">
          {/* Cabeçalho do modal com o botão de fechar VERMELHO à direita. */}
          <div className="flex flex-wrap items-center gap-2 pr-10">
            <DialogTitle asChild>
              <h2 className="text-xl font-bold text-foreground">
                Pipelines e túneis de vendas: <span className="font-semibold">negócios</span>
              </h2>
            </DialogTitle>
            <div className="ml-auto flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    Extensões <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem disabled>Em breve</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="ghost" size="sm" title="Ajuda">
                <CircleHelp className="h-4 w-4" aria-hidden="true" /> Ajuda
              </Button>
              <Button
                size="sm"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                onClick={() => setPipelineDialog({ open: true, pipeline: null })}
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Adicionar pipeline
              </Button>
            </div>
          </div>
          <DialogDescription className="sr-only">
            Gerencie os pipelines e as fases do funil de vendas. Feche com o botão vermelho ou
            pressionando Escape.
          </DialogDescription>

          {/* X vermelho no canto superior direito (padrão dos modais do Bitrix24). */}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Fechar"
            className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-red-600 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 motion-reduce:transition-none dark:hover:bg-red-950"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="mt-4 space-y-4">
            {loading && (
              <div className="flex items-center gap-2 p-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Carregando
                pipelines…
              </div>
            )}

            {loadError && (
              <p role="alert" className="text-sm text-destructive">
                {loadError}
              </p>
            )}

            <Card className="divide-y p-0">
              {rows.length === 0 && (
                <p className="p-6 text-sm text-muted-foreground">
                  Nenhum pipeline ainda. Use “Adicionar pipeline” para criar o primeiro túnel de
                  vendas.
                </p>
              )}

              {rows.map(({ pipeline, stages }) => (
                <section key={pipeline.id} className="p-4">
                  <div className="flex items-start gap-3">
                    {/* Alça de arrastar + nome do pipeline e links de automação. */}
                    <div className="flex min-w-56 shrink-0 flex-col">
                      <div className="flex items-center gap-1">
                        <GripVertical
                          className="h-4 w-4 text-muted-foreground/60"
                          aria-hidden="true"
                        />
                        <button
                          type="button"
                          className="rounded px-1 text-left text-sm font-semibold text-foreground hover:underline"
                          onClick={() => setPipelineDialog({ open: true, pipeline })}
                          aria-label={`Renomear pipeline ${pipeline.name}`}
                        >
                          {pipeline.name}
                        </button>
                        <Pencil className="h-3 w-3 text-muted-foreground/60" aria-hidden="true" />
                      </div>
                      <div className="mt-1 flex flex-col gap-0.5 pl-6 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <span className="border-b border-dashed border-muted-foreground/40">
                            Configurar regras de automação
                          </span>
                          <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-muted-foreground/20 text-[9px]">
                            ?
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" aria-hidden="true" />
                          <span className="border-b border-dashed border-muted-foreground/40">
                            Incentivo de Vendas
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Faixa de fases: grupos EM ANDAMENTO / BEM SUCEDIDO / FALHA. */}
                    <div className="flex min-w-0 flex-1 flex-wrap items-start gap-x-5 gap-y-3">
                      {KIND_ORDER.map((kind) => {
                        const items = stages.filter((s) => s.kind === kind)
                        if (items.length === 0 && kind !== 'progress') return null
                        return (
                          <div key={kind} className="min-w-0">
                            <div className="mb-1 flex items-center gap-1">
                              <StageGroupLabel kind={kind} />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {items.map((stage) => (
                                <span
                                  key={stage.id}
                                  className="relative inline-flex flex-col items-center"
                                >
                                  <StagePill stage={stage} />
                                  {/* indicador circular abaixo da pílula */}
                                  <span
                                    aria-hidden="true"
                                    className="mt-1 h-2.5 w-2.5 rounded-full border-2"
                                    style={{ borderColor: stage.color }}
                                  />
                                  {/* botão "+" no canto (última fase / falha) */}
                                  {kind !== 'progress' && (
                                    <button
                                      type="button"
                                      onClick={() => openAddStage(pipeline, stage)}
                                      className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-background text-[11px] font-bold shadow"
                                      style={{ color: stage.color }}
                                      aria-label={`Adicionar fase após ${stage.name}`}
                                    >
                                      <Plus className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                  )}
                                </span>
                              ))}
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-muted-foreground"
                                onClick={() => openAddStage(pipeline, null)}
                                aria-label={`Adicionar fase em ${STAGE_KIND_LABELS[kind]}`}
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    {/* Ações do pipeline */}
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground"
                        onClick={() => setPipelineDialog({ open: true, pipeline })}
                        aria-label={`Renomear pipeline ${pipeline.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => setPendingDelete(pipeline)}
                        aria-label={`Excluir pipeline ${pipeline.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </section>
              ))}

              {/* Linha fantasma + balão TÚNEL (representação simplificada). */}
              {rows.length > 0 && (
                <div className="relative flex items-center gap-6 p-4">
                  <div className="flex w-56 flex-col gap-2" aria-hidden="true">
                    <span className="h-2 w-40 rounded bg-muted" />
                    <span className="h-2 w-28 rounded bg-muted" />
                  </div>
                  <div
                    className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
                    aria-hidden="true"
                  >
                    <div className="rounded border border-dashed border-muted-foreground/40 p-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <GhostPill key={i} />
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full border bg-background px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Túnel
                  </span>
                </div>
              )}

              {/* Rodapé: ADICIONAR PIPELINE */}
              <div className="p-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  onClick={() => setPipelineDialog({ open: true, pipeline: null })}
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Adicionar pipeline
                </Button>
              </div>
            </Card>
          </div>
        </div>

        <PipelineDialog
          open={pipelineDialog.open}
          onOpenChange={(o) => setPipelineDialog((d) => ({ ...d, open: o }))}
          pipeline={pipelineDialog.pipeline}
          tenantId={tenantId}
          onSaved={reload}
        />

        <StageEditDialog
          open={stageDialog.open}
          onOpenChange={(o) => setStageDialog((d) => ({ ...d, open: o }))}
          stage={stageDialog.stage}
          pipelineId={stageDialog.pipeline?.id ?? ''}
          tenantId={tenantId}
          stages={
            stageDialog.pipeline
              ? (rows.find((r) => r.pipeline.id === stageDialog.pipeline!.id)?.stages ?? [])
              : []
          }
          onSaved={reload}
        />

        <AlertDialog
          open={pendingDelete !== null}
          onOpenChange={(o) => !o && setPendingDelete(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir pipeline?</AlertDialogTitle>
              <AlertDialogDescription>
                “{pendingDelete?.name}” e todas as suas fases serão removidos permanentemente. Os
                negócios das fases ficarão sem fase.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDelete}>Excluir</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  )
}
