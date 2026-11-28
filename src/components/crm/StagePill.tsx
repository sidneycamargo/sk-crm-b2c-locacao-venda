import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  contrastText,
  STAGE_KIND_LABELS,
  type DealStage,
  type StageKind,
} from '@/lib/crm/pipelines-service'

/**
 * Pílula de fase em formato de seta/chevron (padrão Bitrix24) — usada na tela
 * de gestão de pipelines e no kanban de Negócios (header da coluna).
 */
export function StagePill({
  stage,
  className,
  children,
}: {
  stage: Pick<DealStage, 'name' | 'color' | 'kind'>
  className?: string
  children?: React.ReactNode
}) {
  const color = stage.color || '#2f7de1'
  return (
    <span
      className={cn(
        'relative inline-flex min-w-24 max-w-56 items-center rounded-l-full rounded-r-md py-1.5 pl-3 pr-6 text-xs font-semibold shadow',
        className,
      )}
      style={{ backgroundColor: color, color: contrastText(color) }}
      title={stage.name}
    >
      <span className="truncate">{stage.name}</span>
      <span aria-hidden="true" className="absolute right-0 top-0 h-full w-4 overflow-hidden">
        {/* ponta em seta */}
        <ChevronRight
          className="absolute -right-1 top-1/2 h-8 w-8 -translate-y-1/2"
          style={{ color, strokeWidth: 3 }}
        />
      </span>
      {children}
    </span>
  )
}

/**
 * Cabeçalho de coluna do kanban: mesma pílula em seta, com contador.
 */
export function StageColumnHeader({
  stage,
  count,
}: {
  stage: Pick<DealStage, 'name' | 'color' | 'kind'>
  count: number
}) {
  return (
    <StagePill stage={stage} className="pr-8">
      <span className="ml-auto pl-1 text-[11px] opacity-80">{count}</span>
    </StagePill>
  )
}

/** Rótulo de grupo (EM ANDAMENTO / BEM SUCEDIDO / FALHA) com o ícone do tipo. */
export function StageGroupLabel({ kind }: { kind: StageKind }) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
      {kind === 'success' ? '✓' : kind === 'failure' ? '×' : ''} {STAGE_KIND_LABELS[kind]}
    </span>
  )
}
