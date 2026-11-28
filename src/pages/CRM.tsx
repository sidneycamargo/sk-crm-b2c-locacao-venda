import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Calendar, Filter, MoreHorizontal, Plus, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { useAppearance } from '@/hooks/use-appearance'
import { useAuth } from '@/hooks/use-auth'
import { usePermissions } from '@/hooks/use-permissions'
import { toast } from '@/hooks/use-toast'
import { PIPELINE_STAGES } from '@/lib/appearance'
import {
  contrastText,
  listPipelinesWithStages,
  type DealStage,
  type PipelineWithStages,
} from '@/lib/crm/pipelines-service'
import { PipelinesModal } from '@/components/crm/PipelinesModal'
import { listDeals, moveDeal, type Deal } from '@/lib/crm/deals-service'

const PIPELINE_STORAGE_KEY = 'crm-selected-pipeline-id'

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

/** Cartão exibido no kanban: negócio real (persistido) ou demonstração local. */
interface KanbanCard {
  id: string
  stageId: string | null
  title: string
  client: string
  value: number
  priority: 'high' | 'normal' | 'low'
  date: string
  persisted: boolean
}

/** Coluna do kanban para renderizar, vinda do pipeline ou do fallback clássico. */
interface DisplayStage {
  id: string
  name: string
  color: string
}

export default function CRM() {
  const { settings } = useAppearance()
  const { user } = useAuth()
  // O item "Pipelines e túneis de vendas" (seletor ou menu da topbar) abre o
  // modal de gestão em cima do kanban, via ?pipelines=1.
  const [searchParams, setSearchParams] = useSearchParams()
  const pipelinesModalOpen = searchParams.get('pipelines') === '1'
  const [cards] = useState(initialCards)
  const [tab, setTab] = useState<(typeof TABS)[number]>('Kanban')
  const [search, setSearch] = useState('')
  const [dragId, setDragId] = useState<string | null>(null)
  const [deals, setDeals] = useState<Deal[] | null>(null)
  // Arrastar negócios é restrito a administrador e gestor (can_manage_deals).
  const { canManageDeals } = usePermissions()
  const [pipelines, setPipelines] = useState<PipelineWithStages[]>([])
  const [selectedPipelineId, setSelectedPipelineId] = useState(
    () => localStorage.getItem(PIPELINE_STORAGE_KEY) ?? '',
  )

  const tenantId = user?.tenant ?? ''

  // Carrega os pipelines do tenant (com fases) para o seletor e as colunas.
  const reloadPipelines = useCallback(async () => {
    if (!tenantId) return
    try {
      setPipelines(await listPipelinesWithStages(tenantId))
    } catch {
      // Sem pipelines carregáveis, o kanban usa as fases clássicas.
      setPipelines([])
    }
  }, [tenantId])

  useEffect(() => {
    void reloadPipelines()
  }, [reloadPipelines])

  const selected = useMemo(
    () => pipelines.find((p) => p.pipeline.id === selectedPipelineId) ?? pipelines[0],
    [pipelines, selectedPipelineId],
  )

  const selectPipeline = (id: string) => {
    setSelectedPipelineId(id)
    localStorage.setItem(PIPELINE_STORAGE_KEY, id)
  }

  // Colunas exibidas: fases do pipeline selecionado (ou as fases clássicas,
  // com as cores configuradas em Configurações → Aparência, como fallback).
  const stages: DisplayStage[] = useMemo(() => {
    if (selected && selected.stages.length > 0) {
      return selected.stages.map((s: DealStage) => ({
        id: s.id,
        name: s.name,
        color: s.color || '#3B82F6',
      }))
    }
    return PIPELINE_STAGES.map((s) => ({
      id: s.id,
      name: s.title,
      color: settings.kanbanStages.find((k) => k.id === s.id)?.color ?? '#3B82F6',
    }))
  }, [selected, settings.kanbanStages])

  // Negócios de demonstração usam colunas c1..c5: mapeia pela posição na
  // lista de fases do pipeline (a 1ª fase recebe os da c1, e assim por diante).
  const columnIdOf = useCallback(
    (card: Card): string | null => {
      if (!selected || selected.stages.length === 0) return card.columnId
      const idx = Number(card.columnId.replace('c', '')) - 1
      return stages[idx]?.id ?? null
    },
    [selected, stages],
  )

  // Negócios reais do tenant (coleção deals). Sem negócios salvos, o kanban
  // mostra os cartões de demonstração, que não são persistidos.
  useEffect(() => {
    if (!tenantId) return
    let active = true
    listDeals(tenantId)
      .then((list) => {
        if (active) setDeals(list)
      })
      .catch(() => {
        if (active) setDeals([])
      })
    return () => {
      active = false
    }
  }, [tenantId])

  const kanbanCards: KanbanCard[] = useMemo(() => {
    if (deals && deals.length > 0) {
      return deals.map((d) => ({
        id: d.id,
        stageId: d.stage,
        title: d.title,
        client: d.client,
        value: d.value,
        priority: d.priority,
        date: d.date_label,
        persisted: true,
      }))
    }
    return cards.map((c) => ({
      id: c.id,
      stageId: columnIdOf(c),
      title: c.title,
      client: c.client,
      value: c.value,
      priority: c.priority,
      date: c.date,
      persisted: false,
    }))
  }, [deals, cards, columnIdOf])

  const visible = useMemo(
    () =>
      kanbanCards.filter(
        (c) =>
          !search ||
          c.title.toLowerCase().includes(search.toLowerCase()) ||
          c.client.toLowerCase().includes(search.toLowerCase()),
      ),
    [kanbanCards, search],
  )

  const canDragCard = (card: KanbanCard) => canManageDeals && card.persisted

  // Muda a fase do negócio (otimista) e persiste na coleção deals. O servidor
  // também recusa a mudança para perfis sem can_manage_deals.
  const moveCard = async (cardId: string, stageId: string | null) => {
    setDragId(null)
    const card = kanbanCards.find((c) => c.id === cardId)
    if (!canManageDeals || !card || !card.persisted || !stageId || card.stageId === stageId) return
    const previous = deals
    setDeals((prev) => prev?.map((d) => (d.id === cardId ? { ...d, stage: stageId } : d)) ?? prev)
    try {
      const saved = await moveDeal(cardId, stageId)
      setDeals((prev) => prev?.map((d) => (d.id === saved.id ? saved : d)) ?? prev)
    } catch {
      setDeals(previous)
      toast({
        variant: 'destructive',
        title: 'Não foi possível mover o negócio',
        description: 'Tente novamente.',
      })
    }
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

          {/* Seletor de pipeline: pipelines do tenant + gestão de pipelines */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="bg-card/80 font-medium">
                <Filter className="mr-1 h-4 w-4" aria-hidden="true" />
                {selected?.pipeline.name ?? 'Pipeline padrão'}
                <span className="ml-1 text-xs">▾</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              {pipelines.map(({ pipeline }) => (
                <DropdownMenuItem key={pipeline.id} onSelect={() => selectPipeline(pipeline.id)}>
                  <span
                    className={cn(
                      'truncate',
                      pipeline.id === selected?.pipeline.id && 'font-semibold',
                    )}
                  >
                    {pipeline.name}
                  </span>
                </DropdownMenuItem>
              ))}
              {pipelines.length === 0 && (
                <DropdownMenuItem disabled>Pipeline padrão</DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              {/* Neutro em repouso; azul apenas no hover/foco (interação). */}
              <DropdownMenuItem
                onSelect={() => setSearchParams({ pipelines: '1' })}
                className="cursor-pointer focus:bg-primary/20 focus:text-primary data-[highlighted]:bg-primary/20 data-[highlighted]:text-primary"
              >
                Pipelines e túneis de vendas
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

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

      {/* Kanban com colunas coloridas por fase do pipeline selecionado */}
      <div className="flex flex-1 gap-4 overflow-x-auto pb-3 custom-scrollbar">
        {stages.map((stage) => {
          const stageCards = visible.filter((c) => c.stageId === stage.id)
          const total = stageCards.reduce((acc, c) => acc + c.value, 0)
          return (
            <section
              key={stage.id}
              aria-label={`Fase ${stage.name}`}
              onDragOver={(e) => {
                if (canManageDeals) e.preventDefault()
              }}
              onDrop={(e) => {
                e.preventDefault()
                if (dragId) void moveCard(dragId, stage.id)
              }}
              className="flex w-[280px] shrink-0 flex-col rounded-xl"
            >
              <header
                className="flex items-center justify-between rounded-full px-4 py-2 shadow-md"
                style={{ backgroundColor: stage.color, color: contrastText(stage.color) }}
              >
                <h3 className="truncate text-sm font-bold">{stage.name}</h3>
                <span className="text-xs font-semibold opacity-80">{stageCards.length}</span>
              </header>
              <p
                className="mx-auto mt-2 rounded-md bg-card/80 px-2 py-0.5 text-xs font-semibold text-foreground"
                aria-label={`Valor total da fase ${stage.name}`}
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
                    draggable={canDragCard(card)}
                    onDragStart={(e) => {
                      if (!canDragCard(card)) {
                        e.preventDefault()
                        return
                      }
                      setDragId(card.id)
                      e.dataTransfer.setData('text/plain', card.id)
                    }}
                    onDragEnd={() => setDragId(null)}
                    aria-label={`Negócio ${card.title}`}
                    className={cn(
                      'group rounded-lg bg-card p-3 shadow-md transition motion-reduce:transition-none',
                      canDragCard(card) ? 'cursor-grab active:cursor-grabbing' : 'cursor-default',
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
                aria-label={`Novo negócio na fase ${stage.name}`}
                className="mx-auto mt-2 flex rounded-full bg-card/80 p-1.5 text-foreground/70 hover:bg-card hover:text-foreground transition-colors"
              >
                <Plus className="mx-auto h-5 w-5" />
              </button>
            </section>
          )
        })}
      </div>

      {/* Gestão de pipelines em modal sobre o kanban (Bitrix24). */}
      <PipelinesModal
        open={pipelinesModalOpen}
        onOpenChange={(open) => setSearchParams(open ? { pipelines: '1' } : {})}
      />
    </div>
  )
}
