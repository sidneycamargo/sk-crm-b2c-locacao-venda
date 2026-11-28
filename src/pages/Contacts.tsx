import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Mail,
  Phone,
  Plus,
  Search,
  X,
  Pin,
  ChevronDown,
  Inbox,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { getDataProvider } from '@/lib/data'
import { useRealtime } from '@/hooks/use-realtime'
import { formatPhoneBR } from '@/lib/masks'
import type { Contact } from '@/lib/data/types'

/**
 * Tela de Contatos no padrão Bitrix24 (print de referência):
 *  - header com título + fixar, botão verde "+ Criar", filtro dropdown e busca;
 *  - barra de sub-abas/contadores (Recebidos / Planejado / Mais) com contagens reais.
 */

type ContactFilter = 'all' | 'Cliente' | 'Lead'
type ContactTab = 'recebidos' | 'planejado'

const FILTER_LABELS: Record<ContactFilter, string> = {
  all: 'Todos os contatos',
  Cliente: 'Somente clientes',
  Lead: 'Somente leads',
}

/** Primeiro telefone do contato (principal ou extra), exibido como WhatsApp na lista. */
function firstPhone(contact: Contact): string {
  return contact.phone || contact.extra_phones?.[0]?.value || ''
}

/** Primeiro e-mail do contato (principal ou extra). */
function firstEmail(contact: Contact): string {
  return contact.email || contact.extra_emails?.[0]?.value || ''
}

/** Formata o WhatsApp no padrão BR quando há número (o backend guarda só dígitos). */
function formatWhatsApp(contact: Contact): string {
  let digits = firstPhone(contact)
  // normaliza números gravados com código do país (+55) para 10–11 dígitos
  if (digits.length >= 12 && digits.startsWith('55')) digits = digits.slice(2)
  return digits ? formatPhoneBR(digits) : '—'
}

export default function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<ContactFilter>('all')
  const [tab, setTab] = useState<ContactTab | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const loadContacts = () => {
    getDataProvider()
      .listContacts({ page: 1, perPage: 100, sort: '-created' })
      .then((res) => setContacts(res.items))
      .catch((e) => console.error(e))
  }

  useEffect(() => {
    loadContacts()
  }, [])

  useRealtime('contacts', loadContacts)

  const filtered = contacts.filter((c) => {
    if (filter !== 'all' && c.type !== filter) return false
    const q = search.toLowerCase()
    if (!q) return true
    return c.name.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q)
  })

  // Contagens reais: "Recebidos" = inbound (recebidos por mensagem), "Planejado" = leads
  const total = contacts.length
  const clientes = contacts.filter((c) => c.type === 'Cliente').length
  const leads = contacts.filter((c) => c.type === 'Lead').length

  const tabs: { id: ContactTab; label: string; count: number; icon: any }[] = [
    { id: 'recebidos', label: 'Recebidos', count: clientes, icon: Inbox },
    { id: 'planejado', label: 'Planejado', count: leads, icon: Clock },
  ]

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header da página (padrão Bitrix24) */}
      <div className="rounded-xl bg-card p-4 sm:p-5 border shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Contatos</h1>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Fixar painel de contatos"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
            >
              <Pin className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2 lg:justify-end">
            <Button className="bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-600">
              <Plus className="mr-1 h-4 w-4" /> Criar
            </Button>

            <div className="flex items-center overflow-hidden rounded-md border shadow-sm">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="rounded-none bg-muted/60 font-medium hover:bg-muted"
                    aria-label="Filtrar contatos"
                  >
                    {FILTER_LABELS[filter]}
                    <ChevronDown className="ml-1 h-3.5 w-3.5 opacity-70" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuRadioGroup
                    value={filter}
                    onValueChange={(v) => setFilter(v as ContactFilter)}
                  >
                    <DropdownMenuRadioItem value="all">Todos os contatos</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Cliente">Somente clientes</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Lead">Somente leads</DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              {filter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  aria-label="Remover filtro"
                  className="border-l px-2 py-2 text-muted-foreground hover:bg-muted"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={inputRef}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="pesquisa"
                aria-label="Pesquisar contatos"
                className="pl-9 pr-8"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    inputRef.current?.focus()
                  }}
                  aria-label="Limpar pesquisa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Barra de contadores (sub-abas estilo Bitrix24) */}
        <div
          className="mt-4 flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Filtros de contatos"
        >
          {tabs.map(({ id, label, count, icon: Icon }) => {
            const active = tab === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(active ? null : id)}
                className={cn(
                  'flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium transition-colors motion-reduce:transition-none',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground hover:bg-muted/70',
                )}
              >
                <span className="rounded-full bg-foreground/10 px-1.5 text-xs font-semibold tabular-nums">
                  {count}
                </span>
                <Icon className="h-3.5 w-3.5 opacity-70" aria-hidden />
                {label}
              </button>
            )
          })}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm font-medium text-foreground hover:bg-muted/70 transition-colors"
              >
                <span className="rounded-full bg-foreground/10 px-1.5 text-xs font-semibold tabular-nums">
                  {total}
                </span>
                Mais
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuRadioGroup value="all" onValueChange={() => setFilter('all')}>
                <DropdownMenuRadioItem value="all">
                  Todos os contatos ({total})
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="Cliente">Clientes ({clientes})</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="Lead">Leads ({leads})</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <span className="sr-only" role="status">
            {total} contatos no total, {clientes} clientes e {leads} leads
          </span>
        </div>
      </div>

      {/* Lista */}
      <div className="rounded-xl border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Contato</TableHead>
              <TableHead>WhatsApp</TableHead>
              <TableHead>E-mail</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Origem</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((contact) => (
              <TableRow key={contact.id} className="hover:bg-muted/50">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage
                        src={`https://img.usecurling.com/ppl/thumbnail?seed=${contact.id}`}
                        alt=""
                      />
                      <AvatarFallback>{contact.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <span className="font-medium">{contact.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatWhatsApp(contact)}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground truncate max-w-[24ch]">
                  {firstEmail(contact) || '—'}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={contact.type === 'Cliente' ? 'default' : 'secondary'}
                    className="font-normal"
                  >
                    {contact.type || 'Desconhecido'}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{contact.source}</TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  <CheckCircle2 className="mx-auto mb-2 h-6 w-6 opacity-40" aria-hidden />
                  Nenhum contato encontrado para os filtros atuais.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <p className="px-1 text-xs text-muted-foreground">
        <Link to="/contatos/novo" className="underline underline-offset-4 hover:text-foreground">
          Criar novo contato completo
        </Link>
      </p>
    </div>
  )
}
