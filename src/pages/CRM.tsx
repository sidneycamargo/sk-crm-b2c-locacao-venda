import { useMemo, useState } from 'react'
import { Calendar, MoreHorizontal, Plus, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useAppearance } from '@/hooks/use-appearance'
import { PIPELINE_STAGES } from '@/lib/appearance'

interface Card {
  id: string
  columnId: string
  title: string
  client: string
  value: number
  priority: 'high' | 'normal' | 'low'
  date: string
}

const initialCards: Card[] = [
  {
    id: '1',
    columnId: 'c1',
    title: 'Compra Apto Pinheiros',
    client: 'Marcos Silva',
    value: 850000,
    priority: 'high',
    date: 'Hoje',
  },
  {
    id: '2',
    columnId: 'c1',
    title: 'Locação Sala Comercial',
    client: 'Tech Solutions LTDA',
    value: 5500,
    priority: 'normal',
    date: 'Ontem',
  },
  {
    id: '3',
    columnId: 'c2',
    title: 'Casa Vila Madalena',
    client: 'Ana Paula',
    value: 1200000,
    priority: 'high',
    date: '2 dias atrás',
  },
  {
    id: '4',
    columnId: 'c3',
    title: 'Galpão Industrial',
    client: 'Logística SP',
    value: 15000,
    priority: 'low',
    date: '1 semana',
  },
  {
    id: '5',
    columnId: 'c4',
    title: 'Cobertura Jardins',
    client: 'Roberto Carlos',
    value: 3500000,
    priority: 'normal',
    date: 'Hoje',
  },
]

const TABS = ['Kanban', 'Lista', 'Atividades', 'Calendário'] as const

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  })
}

/** Texto preto ou branco sobre a cor da fase, conforme o luminância. */
function contrastText(hex: string): string {
  const int = parseInt(hex.replace('#', ''), 16)
  const lum = (0.299 * ((int >> 16) & 255) + 0.587 * ((int >> 8) & 255) + 0.114 * (int & 255)) / 255
  return lum > 0.6 ? '#1e293b' : '#ffffff'
}

export default function CRM() {
  const { settings } = useAppearance()
  const [cards, setCards] = useState(initialCards)
  const [tab, setTab] = useState<(typeof TABS)[number]>('Kanban')
  const [search, setSearch] = useState('')
  const [dragId, setDragId] = useState<string | null>(null)

  const visible = useMemo(
    () =>
      cards.filter(
        (c) =>
          !search ||
          c.title.toLowerCase().includes(search.toLowerCase()) ||
          c.client.toLowerCase().includes(search.toLowerCase()),
      ),
    [cards, search],
  )

  const handleDrop = (columnId: string) => {
    if (dragId) setCards((prev) => prev.map((c) => (c.id === dragId ? { ...c, columnId } : c)))
    setDragId(null)
  }

  return (
    <div className="flex h-[calc(100dvh-8.5rem)] flex-col gap-4 animate-fade-in">
      {/* Cabeçalho da página no padrão da referência */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-foreground drop-shadow">Negócios</h1>
          <div className="flex overflow-hidden rounded-md shadow-sm">
            <Button className="rounded-none px-4">
              <Plus className="mr-1 h-4 w-4" /> Criar
            </Button>
            <Button
              className="rounded-none border-l border-primary-foreground/20 px-2"
              aria-label="Mais opções de criação"
            >
              <span className="text-xs">▾</span>
            </Button>
          </div>
          <Button variant="outline" className="bg-card/80 font-medium">
            Pipeline padrão
          </Button>
          <div className="relative ml-auto w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="pesquisa"
              aria-label="Pesquisar negócios"
              className="pl-9 pr-8 rounded-full"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Limpar pesquisa"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Visualizações"
        >
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                'rounded-md px-3 py-1 text-sm font-medium transition-colors',
                tab === t
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card/80 text-foreground hover:bg-card',
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Kanban com colunas coloridas por fase */}
      <div className="flex flex-1 gap-4 overflow-x-auto pb-3 custom-scrollbar">
        {PIPELINE_STAGES.map((stage) => {
          const color = settings.kanbanStages.find((s) => s.id === stage.id)?.color ?? '#3B82F6'
          const stageCards = visible.filter((c) => c.columnId === stage.id)
          const total = stageCards.reduce((acc, c) => acc + c.value, 0)
          return (
            <section
              key={stage.id}
              aria-label={`Fase ${stage.title}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(stage.id)}
              className="flex w-[280px] shrink-0 flex-col rounded-xl"
            >
              <header
                className="flex items-center justify-between rounded-full px-4 py-2 shadow-md"
                style={{ backgroundColor: color, color: contrastText(color) }}
              >
                <h3 className="truncate text-sm font-bold">{stage.title}</h3>
                <span className="text-xs font-semibold opacity-80">{stageCards.length}</span>
              </header>
              <p
                className="mx-auto mt-2 rounded-md bg-card/80 px-2 py-0.5 text-xs font-semibold text-foreground"
                aria-label={`Valor total da fase ${stage.title}`}
              >
                {formatBRL(total)}
              </p>
              <button
                type="button"
                className="mx-auto mt-2 rounded-full bg-card/80 px-3 py-1 text-xs font-medium text-foreground hover:bg-card transition-colors"
              >
                + Negócio rápido
              </button>

              <div className="mt-2 flex-1 space-y-2.5 overflow-y-auto pr-0.5 custom-scrollbar">
                {stageCards.map((card) => (
                  <article
                    key={card.id}
                    draggable
                    onDragStart={() => setDragId(card.id)}
                    onDragEnd={() => setDragId(null)}
                    aria-label={`Negócio ${card.title}`}
                    className={cn(
                      'group cursor-grab rounded-lg bg-card p-3 shadow-md transition active:cursor-grabbing motion-reduce:transition-none',
                      dragId === card.id && 'opacity-50',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold leading-tight line-clamp-2">
                        {card.title}
                      </h4>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Opções de ${card.title}`}
                        className="-mr-1 -mt-1 h-6 w-6 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-primary">{formatBRL(card.value)}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <Avatar className="h-5 w-5">
                        <AvatarImage
                          src={`https://img.usecurling.com/ppl/thumbnail?seed=${card.id}`}
                          alt=""
                        />
                        <AvatarFallback>{card.client.slice(0, 1)}</AvatarFallback>
                      </Avatar>
                      <span className="truncate text-xs text-muted-foreground">{card.client}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-1 border-t pt-1.5 text-[11px] text-muted-foreground">
                      <Calendar className="h-3 w-3" /> {card.date}
                      <Badge variant="secondary" className="ml-auto text-[10px]">
                        {card.priority === 'high'
                          ? 'Alta'
                          : card.priority === 'low'
                            ? 'Baixa'
                            : 'Normal'}
                      </Badge>
                    </div>
                  </article>
                ))}
              </div>
              <button
                type="button"
                aria-label={`Novo negócio na fase ${stage.title}`}
                className="mx-auto mt-2 flex rounded-full bg-card/80 p-1.5 text-foreground/70 hover:bg-card hover:text-foreground transition-colors"
              >
                <Plus className="mx-auto h-5 w-5" />
              </button>
            </section>
          )
        })}
      </div>
    </div>
  )
}
