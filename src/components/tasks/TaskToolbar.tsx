import { ChevronDown, Pin, Plus, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const VIEW_TABS = ['Lista', 'Prazo', 'Planejador', 'Calendário', 'Gantt'] as const

interface TaskToolbarProps {
  query: string
  onQueryChange: (value: string) => void
  onlyOpen: boolean
  onOnlyOpenChange: (value: boolean) => void
  onCreate: () => void
  overdueCount: number
  commentsCount: number
}

/** Cabeçalho "Minhas Tarefas" e barra de visualização, no padrão do print Bitrix24. */
export function TaskToolbar({
  query,
  onQueryChange,
  onlyOpen,
  onOnlyOpenChange,
  onCreate,
  overdueCount,
  commentsCount,
}: TaskToolbarProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          Minhas Tarefas
          <Pin className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </h1>

        <Button
          type="button"
          onClick={onCreate}
          className="bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Criar
        </Button>

        <Button type="button" variant="outline" disabled title="Em breve" className="gap-1">
          Todas as funções
          <ChevronDown className="h-4 w-4 opacity-70" aria-hidden="true" />
        </Button>

        {onlyOpen ? (
          <span className="inline-flex items-center gap-1 rounded-md border bg-card px-2 py-1 text-sm">
            Em andamento
            <button
              type="button"
              onClick={() => onOnlyOpenChange(false)}
              aria-label="Remover filtro Em andamento"
              className="rounded-sm p-0.5 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </span>
        ) : (
          <Button type="button" variant="outline" size="sm" onClick={() => onOnlyOpenChange(true)}>
            Filtrar em andamento
          </Button>
        )}

        <div className="relative w-full max-w-xs sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Pesquisa"
            aria-label="Pesquisar tarefas por título"
            autoComplete="off"
            className="pl-9 pr-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Limpar pesquisa"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <div
          className="flex items-center rounded-md bg-muted p-0.5"
          role="group"
          aria-label="Visualização"
        >
          {VIEW_TABS.map((tab) => {
            const active = tab === 'Lista'
            return (
              <button
                key={tab}
                type="button"
                disabled={!active}
                aria-current={active ? 'true' : undefined}
                title={active ? undefined : 'Em breve'}
                className={
                  active
                    ? 'rounded-sm bg-background px-3 py-1 font-medium text-foreground shadow-sm'
                    : 'cursor-not-allowed rounded-sm px-3 py-1 text-muted-foreground opacity-70'
                }
              >
                {tab}
              </button>
            )
          })}
        </div>

        <span className="rounded-md bg-muted px-3 py-1 text-muted-foreground">
          <strong className="text-foreground">{overdueCount}</strong> Atrasada
        </span>
        <span className="rounded-md bg-muted px-3 py-1 text-muted-foreground">
          <strong className="text-foreground">{commentsCount}</strong> Comentários
        </span>
      </div>
    </div>
  )
}
