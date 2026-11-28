import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export type BulkAction = 'complete' | 'reopen' | 'delete'

const BULK_LABELS: Record<BulkAction, string> = {
  complete: 'Concluir',
  reopen: 'Reabrir',
  delete: 'Excluir',
}

const PER_PAGE_OPTIONS = [10, 25, 50, 100]

interface TaskTableFooterProps {
  selectedCount: number
  totalCount: number
  pages: number
  page: number
  perPage: number
  busy: boolean
  onPageChange: (page: number) => void
  onPerPageChange: (perPage: number) => void
  onApply: (action: BulkAction, applyToAll: boolean) => void
}

/** Rodapé do card (contagens, paginação) e barra de ações em massa. */
export function TaskTableFooter({
  selectedCount,
  totalCount,
  pages,
  page,
  perPage,
  busy,
  onPageChange,
  onPerPageChange,
  onApply,
}: TaskTableFooterProps) {
  const [showTotal, setShowTotal] = useState(false)
  const [action, setAction] = useState<BulkAction | ''>('')
  const [applyToAll, setApplyToAll] = useState(false)
  const ids = useId()
  const registrosId = `${ids}-registros`
  const todosId = `${ids}-todos`
  const canApply = action !== '' && selectedCount > 0 && !busy

  return (
    <div className="border-t">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs uppercase tracking-wide text-muted-foreground">
        <div className="flex flex-wrap items-center gap-6">
          <span>
            Selecionado:{' '}
            <strong className="text-foreground">
              {selectedCount}/{totalCount}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => setShowTotal(true)}
            className="rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Total: {showTotal ? totalCount : 'Mostrar'}
          </button>
          <span>
            Páginas: <strong className="text-foreground">{pages}</strong>
          </span>
          {pages > 1 && (
            <span className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
                aria-label="Página anterior"
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2"
                disabled={page >= pages}
                onClick={() => onPageChange(page + 1)}
                aria-label="Próxima página"
              >
                Próxima
              </Button>
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span id={registrosId}>Registros:</span>
          <Select value={String(perPage)} onValueChange={(v) => onPerPageChange(Number(v))}>
            <SelectTrigger className="h-8 w-24" aria-labelledby={registrosId}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PER_PAGE_OPTIONS.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t px-4 py-3">
        <Select value={action || undefined} onValueChange={(v) => setAction(v as BulkAction)}>
          <SelectTrigger className="h-9 w-48 uppercase" aria-label="Ação em massa">
            <SelectValue placeholder="Selecionar ação" />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(BULK_LABELS) as BulkAction[]).map((key) => (
              <SelectItem key={key} value={key}>
                {BULK_LABELS[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          disabled={!canApply}
          onClick={() => action && onApply(action, applyToAll)}
          className="bg-primary/80 text-primary-foreground hover:bg-primary disabled:opacity-50"
        >
          Aplicar
        </Button>
        <div className="flex items-center gap-2">
          <Checkbox
            id={todosId}
            checked={applyToAll}
            onCheckedChange={(v) => setApplyToAll(v === true)}
          />
          <Label htmlFor={todosId} className="text-xs uppercase tracking-wide">
            Para todos
          </Label>
        </div>
      </div>
    </div>
  )
}
