import { useState } from 'react'
import { Plus, MoreHorizontal, Calendar, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const initialColumns = [
  { id: 'c1', title: 'Lead', color: 'bg-slate-200' },
  { id: 'c2', title: 'Contato Inicial', color: 'bg-blue-100' },
  { id: 'c3', title: 'Proposta', color: 'bg-yellow-100' },
  { id: 'c4', title: 'Negociação', color: 'bg-orange-100' },
  { id: 'c5', title: 'Fechado/Ganhado', color: 'bg-green-100' },
]

const initialCards = [
  {
    id: '1',
    columnId: 'c1',
    title: 'Compra Apto Pinheiros',
    client: 'Marcos Silva',
    value: 'R$ 850.000',
    priority: 'high',
    date: 'Hoje',
  },
  {
    id: '2',
    columnId: 'c1',
    title: 'Locação Sala Comercial',
    client: 'Tech Solutions LTDA',
    value: 'R$ 5.500/m',
    priority: 'normal',
    date: 'Ontem',
  },
  {
    id: '3',
    columnId: 'c2',
    title: 'Casa Vila Madalena',
    client: 'Ana Paula',
    value: 'R$ 1.2M',
    priority: 'high',
    date: '2 dias atrás',
  },
  {
    id: '4',
    columnId: 'c3',
    title: 'Galpão Industrial',
    client: 'Logística SP',
    value: 'R$ 15.000/m',
    priority: 'low',
    date: '1 semana',
  },
  {
    id: '5',
    columnId: 'c4',
    title: 'Cobertura Jardins',
    client: 'Roberto Carlos',
    value: 'R$ 3.5M',
    priority: 'normal',
    date: 'Hoje',
  },
]

export default function CRM() {
  const [cards, setCards] = useState(initialCards)

  // Very simple simulation of Drag and Drop using HTML5 API
  const handleDragStart = (e: React.DragEvent, cardId: string) => {
    e.dataTransfer.setData('cardId', cardId)
  }

  const handleDrop = (e: React.DragEvent, columnId: string) => {
    e.preventDefault()
    const cardId = e.dataTransfer.getData('cardId')
    setCards(cards.map((c) => (c.id === cardId ? { ...c, columnId } : c)))
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-500'
      case 'low':
        return 'bg-slate-400'
      default:
        return 'bg-blue-500'
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] animate-fade-in space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 bg-card p-4 rounded-lg border shadow-sm">
        <h1 className="text-2xl font-bold">Vendas de Imóveis</h1>
        <div className="flex items-center gap-2">
          <Input placeholder="Buscar no pipeline..." className="w-64 bg-muted/50" />
          <Select defaultValue="all">
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Responsável" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Agentes</SelectItem>
              <SelectItem value="me">Meus Negócios</SelectItem>
            </SelectContent>
          </Select>
          <Button>Novo Negócio</Button>
        </div>
      </div>

      <div className="flex-1 flex gap-4 overflow-x-auto pb-4 custom-scrollbar snap-x">
        {initialColumns.map((column) => (
          <div
            key={column.id}
            className="flex-shrink-0 w-[300px] flex flex-col bg-muted/30 rounded-xl border border-border/50 snap-center"
            onDrop={(e) => handleDrop(e, column.id)}
            onDragOver={handleDragOver}
          >
            <div
              className={`p-3 rounded-t-xl border-b ${column.color} flex justify-between items-center bg-opacity-50`}
            >
              <h3 className="font-semibold text-slate-800 text-sm uppercase tracking-wider">
                {column.title}
              </h3>
              <div className="flex items-center gap-1">
                <Badge variant="secondary" className="bg-white/50 text-slate-700">
                  {cards.filter((c) => c.columnId === column.id).length}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 rounded-full hover:bg-white/50"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex-1 p-2 space-y-3 overflow-y-auto custom-scrollbar">
              {cards
                .filter((c) => c.columnId === column.id)
                .map((card) => (
                  <div
                    key={card.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, card.id)}
                    className="bg-card p-3 rounded-lg border shadow-sm cursor-grab active:cursor-grabbing hover:border-primary/50 transition-colors group relative overflow-hidden animate-slide-up"
                  >
                    <div
                      className={`absolute left-0 top-0 bottom-0 w-1 ${getPriorityColor(card.priority)}`}
                    />
                    <div className="flex justify-between items-start mb-2 pl-2">
                      <h4 className="font-medium text-sm leading-tight text-card-foreground line-clamp-2">
                        {card.title}
                      </h4>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5 opacity-0 group-hover:opacity-100 -mr-1 -mt-1"
                      >
                        <MoreHorizontal className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="pl-2 space-y-2">
                      <p className="text-xs font-semibold text-primary">{card.value}</p>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-5 w-5">
                          <AvatarImage
                            src={`https://img.usecurling.com/ppl/thumbnail?seed=${card.id}`}
                          />
                          <AvatarFallback>C</AvatarFallback>
                        </Avatar>
                        <span className="text-xs text-muted-foreground truncate">
                          {card.client}
                        </span>
                      </div>
                      <div className="flex items-center text-[10px] text-muted-foreground pt-1 border-t">
                        <Calendar className="h-3 w-3 mr-1" /> {card.date}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
