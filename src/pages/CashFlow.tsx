import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Wallet,
  WalletCards,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { TitleBar } from '@/components/TitleBar'
import { useNavigate } from 'react-router-dom'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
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
import { useAuth } from '@/hooks/use-auth'
import { getDataProvider } from '@/lib/data'
import { useRealtime } from '@/hooks/use-realtime'
import { usePermissions } from '@/hooks/use-permissions'
import type { CashFlowEntry, CashFlowType } from '@/lib/data/types'
import { CashFlowEntryDialog } from './cash-flow/CashFlowEntryDialog'

const CATEGORY_LABELS: Record<string, string> = {
  aluguel_recebido: 'Aluguel recebido',
  venda_imovel: 'Venda de imóvel',
  sinal_locacao: 'Sinal de locação',
  manutencao: 'Manutenção',
  comissao: 'Comissão',
  impostos: 'Impostos e taxas',
  despesas_administrativas: 'Despesas administrativas',
  outras: 'Outras',
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatDate(value?: string): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('pt-BR')
}

type TypeFilter = 'all' | CashFlowType
type StatusFilter = 'all' | 'pago' | 'pendente'

interface PeriodFilter {
  from: string
  to: string
}

function defaultPeriod(): PeriodFilter {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate()
  return {
    from: `${year}-${month}-01`,
    to: `${year}-${month}-${String(lastDay).padStart(2, '0')}`,
  }
}

export default function CashFlow() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { canViewCashFlow, canManageCashFlow, loading: loadingPerms } = usePermissions()
  const [entries, setEntries] = useState<CashFlowEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CashFlowEntry | null>(null)
  const [deleting, setDeleting] = useState<CashFlowEntry | null>(null)
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [period, setPeriod] = useState<PeriodFilter>(defaultPeriod)
  const [deletingFlag, setDeletingFlag] = useState(false)
  const { toast } = useToast()

  const loadEntries = useCallback(async () => {
    try {
      const res = await getDataProvider().listCashFlowEntries({ perPage: 500, sort: '-due_date' })
      setEntries(res.items)
    } catch {
      toast({
        title: 'Não foi possível carregar os lançamentos',
        description: 'Verifique sua permissão de acesso.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    if (canViewCashFlow) void loadEntries()
    else if (!loadingPerms) setLoading(false)
  }, [canViewCashFlow, loadingPerms, loadEntries])

  useRealtime('cash_flow_entries', loadEntries, canViewCashFlow)

  const filtered = useMemo(() => {
    return entries.filter((entry) => {
      if (typeFilter !== 'all' && entry.type !== typeFilter) return false
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false
      const entryDate = (entry.due_date ?? entry.created).slice(0, 10)
      if (period.from && entryDate < period.from) return false
      if (period.to && entryDate > period.to) return false
      return true
    })
  }, [entries, typeFilter, statusFilter, period])

  const totals = useMemo(() => {
    let entradas = 0
    let saidas = 0
    let pagas = 0
    let pendentes = 0
    for (const entry of filtered) {
      if (entry.type === 'entrada') {
        entradas += entry.amount
        if (entry.status === 'pago') pagas += entry.amount
      } else {
        saidas += entry.amount
        if (entry.status === 'pendente') pendentes += entry.amount
      }
    }
    return {
      entradas,
      saidas,
      saldo: entradas - saidas,
      saldoPago: pagas - saidas,
    }
  }, [filtered])

  const handleDelete = async () => {
    if (!deleting) return
    setDeletingFlag(true)
    try {
      await getDataProvider().deleteCashFlowEntry(deleting.id)
      toast({ title: 'Lançamento excluído' })
      setDeleting(null)
      void loadEntries()
    } catch (err: any) {
      toast({
        title: 'Erro ao excluir',
        description: err?.message ?? 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setDeletingFlag(false)
    }
  }

  if (loadingPerms) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Carregando permissões…
      </div>
    )
  }

  if (!canViewCashFlow) {
    return (
      <Card className="max-w-md mx-auto mt-10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-muted-foreground" /> Acesso restrito
          </CardTitle>
          <CardDescription>
            Somente administradores e gestores podem acessar o Fluxo de Caixa.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const tenantId = user?.tenant ?? ''

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      <TitleBar
        title="Fluxo de Caixa"
        fullBleed
        description="Lançamentos financeiros da sua empresa (entradas e saídas)."
        icon={<WalletCards className="h-5 w-5" aria-hidden="true" />}
        onClose={() => navigate(-1)}
      >
        <div className="mt-2" />
        {canManageCashFlow && (
          <Button
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus className="h-4 w-4 mr-2" /> Novo lançamento
          </Button>
        )}
      </TitleBar>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Saldo do período</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                totals.saldo >= 0 ? 'text-emerald-600' : 'text-red-600'
              }`}
            >
              {formatCurrency(totals.saldo)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Pago: {formatCurrency(totals.saldoPago)}
            </p>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total de entradas</CardTitle>
            <ArrowUpCircle className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              {formatCurrency(totals.entradas)}
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-df">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total de saídas</CardTitle>
            <ArrowDownCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{formatCurrency(totals.saidas)}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle>Filtros</CardTitle>
          <CardDescription>Refine por período, tipo e status.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <Label htmlFor="filter-from">De</Label>
            <Input
              id="filter-from"
              type="date"
              value={period.from}
              onChange={(e) => setPeriod((p) => ({ ...p, from: e.target.value }))}
              className="w-40"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="filter-to">Até</Label>
            <Input
              id="filter-to"
              type="date"
              value={period.to}
              onChange={(e) => setPeriod((p) => ({ ...p, to: e.target.value }))}
              className="w-40"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="filter-type">Tipo</Label>
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as TypeFilter)}>
              <SelectTrigger id="filter-type" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="entrada">Entradas</SelectItem>
                <SelectItem value="saida">Saídas</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="filter-status">Status</Label>
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
              <SelectTrigger id="filter-status" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pago">Pago</SelectItem>
                <SelectItem value="pendente">Pendente</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setTypeFilter('all')
              setStatusFilter('all')
              setPeriod(defaultPeriod())
            }}
          >
            Limpar filtros
          </Button>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Lançamentos</CardTitle>
          <CardDescription>{filtered.length} lançamento(s) no período selecionado.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Carregando…
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              Nenhum lançamento no período.
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    {canManageCashFlow && <TableHead className="text-right">Ações</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(entry.due_date ?? entry.created)}
                      </TableCell>
                      <TableCell className="font-medium max-w-[240px] truncate">
                        {entry.description}
                      </TableCell>
                      <TableCell>{CATEGORY_LABELS[entry.category] ?? entry.category}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            entry.type === 'entrada'
                              ? 'text-emerald-700 border-emerald-200 bg-emerald-50'
                              : 'text-red-700 border-red-200 bg-red-50'
                          }
                        >
                          {entry.type === 'entrada' ? 'Entrada' : 'Saída'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            entry.status === 'pago'
                              ? 'text-emerald-700 border-emerald-200 bg-emerald-50'
                              : 'text-amber-700 border-amber-200 bg-amber-50'
                          }
                        >
                          {entry.status === 'pago' ? 'Pago' : 'Pendente'}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={`text-right font-semibold whitespace-nowrap ${
                          entry.type === 'entrada' ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {entry.type === 'entrada' ? '+' : '−'} {formatCurrency(entry.amount)}
                      </TableCell>
                      {canManageCashFlow && (
                        <TableCell className="text-right whitespace-nowrap">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Editar ${entry.description}`}
                            onClick={() => {
                              setEditing(entry)
                              setDialogOpen(true)
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Excluir ${entry.description}`}
                            onClick={() => setDeleting(entry)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <CashFlowEntryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        entry={editing}
        tenantId={tenantId}
        onSaved={loadEntries}
      />

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir lançamento</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir “{deleting?.description}”? Esta ação não pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingFlag}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void handleDelete()
              }}
              disabled={deletingFlag}
              className="bg-red-600 hover:bg-red-700"
            >
              {deletingFlag && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
