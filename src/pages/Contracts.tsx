import { useCallback, useEffect, useState } from 'react'
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { ContractFormDialog } from '@/components/contracts/ContractFormDialog'
import { ContractDeleteDialog } from '@/components/contracts/ContractDeleteDialog'
import {
  Contract,
  clienteLabel,
  formatContractDate,
  formatMoney,
  listContracts,
} from '@/lib/crm/contracts-service'

/**
 * RELATÓRIO DE CONTRATOS — consulta de contratos de locação.
 * Segue o print de referência: barra de título escura com a data de hoje,
 * busca rápida, botão Novo, Exportação/Pesquisar/Gerar Recibos, tabela com
 * checkbox + lápis + colunas do contrato e rodapé com Visualizar (10/25/50/100)
 * e paginação numerada.
 */

const PAGE_OPTIONS = [10, 25, 50, 100]

const EXPORT_COLUMNS = [
  { key: 'contrato', label: 'Contrato' },
  { key: 'situacao', label: 'Situação' },
  { key: 'cliente', label: 'Cliente' },
  { key: 'telefone', label: 'Telefone' },
  { key: 'data', label: 'Data' },
  { key: 'instalacao', label: 'Instalação' },
  { key: 'devolucao', label: 'Devolução' },
  { key: 'diarias', label: 'Diárias' },
  { key: 'valor_diaria', label: 'Valor Diária' },
  { key: 'total', label: 'Total' },
  { key: 'recibo', label: 'Recibo $' },
  { key: 'numero_recibo', label: 'Número' },
  { key: 'observacao', label: 'Annotation' },
] as const

type ExportColumnKey = (typeof EXPORT_COLUMNS)[number]['key']

const EXPORT_DELIMITERS = [
  { value: 'csv', label: 'CSV (vírgula)' },
  { value: 'csv-semicolon', label: 'CSV (ponto e vírgula)' },
  { value: 'txt', label: 'TXT (tabulado)' },
]

export default function Contracts() {
  const { toast } = useToast()

  const [rows, setRows] = useState<Contract[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [exportCols, setExportCols] = useState<Set<ExportColumnKey>>(
    new Set(EXPORT_COLUMNS.map((c) => c.key)),
  )
  const [exportFormat, setExportFormat] = useState('csv')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Contract | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Contract | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listContracts(page, pageSize, appliedSearch)
      setRows(res.items)
      setTotalItems(res.totalItems)
      setSelected(new Set())
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Erro ao carregar contratos',
        description: err instanceof Error ? err.message : 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }, [appliedSearch, page, pageSize, toast])

  useEffect(() => {
    load()
  }, [load])

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))

  // Corrige a página quando o filtro encolhe a lista.
  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    setSelected((prev) => (prev.size === rows.length ? new Set() : new Set(rows.map((r) => r.id))))
  }

  const handleSearch = (term: string) => {
    setPage(1)
    setAppliedSearch(term)
  }

  const handleSaved = () => {
    load()
  }

  const handleDeleted = () => {
    setDeleteTarget(null)
    load()
  }

  const exportRows = rows.filter((r) => selected.size === 0 || selected.has(r.id))

  const doExport = () => {
    if (exportRows.length === 0) {
      toast({ title: 'Nada para exportar', description: 'A lista está vazia.' })
      return
    }
    const cols = EXPORT_COLUMNS.filter((c) => exportCols.has(c.key))
    const delim = exportFormat === 'txt' ? '\t' : exportFormat === 'csv-semicolon' ? ';' : ','
    const header = cols.map((c) => c.label).join(delim)
    const lines = exportRows.map((r) =>
      cols
        .map((c) => {
          let v: string = ''
          switch (c.key) {
            case 'contrato':
              v = r.numero && r.ano ? `${r.numero}/${r.ano}` : ''
              break
            case 'situacao':
              v = r.situacao || ''
              break
            case 'cliente':
              v = clienteLabel(r)
              break
            case 'telefone':
              v = r.telefone || ''
              break
            case 'data':
              v = formatContractDate(r.data)
              break
            case 'instalacao':
              v = formatContractDate(r.data_instalacao)
              break
            case 'devolucao':
              v = formatContractDate(r.data_devolucao)
              break
            case 'diarias':
              v = r.diarias === undefined || r.diarias === null ? '' : String(r.diarias)
              break
            case 'valor_diaria':
              v = formatMoney(r.valor_diaria)
              break
            case 'total':
              v = formatMoney(r.total)
              break
            case 'recibo':
              v = formatMoney(r.recibo)
              break
            case 'numero_recibo':
              v = r.numero_recibo || ''
              break
            case 'observacao':
              v = (r.observacao || '').replace(/\r?\n/g, ' ')
              break
          }
          if (delim === ',' && /[",\n]/.test(v)) v = `"${v.replace(/"/g, '""')}"`
          else if (delim === ';' && /[;"\n]/.test(v)) v = `"${v.replace(/"/g, '""')}"`
          return v
        })
        .join(delim),
    )
    const blob = new Blob(['\ufeff' + header + '\n' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `contratos-${new Date().toISOString().slice(0, 10)}.${exportFormat === 'txt' ? 'txt' : 'csv'}`
    a.click()
    URL.revokeObjectURL(url)
  }

  const today = new Intl.DateTimeFormat('pt-BR').format(new Date())

  const pageNumbers: number[] = []
  const start = Math.max(1, Math.min(page - 2, totalPages - 4))
  for (let i = start; i < start + 5 && i <= totalPages; i++) pageNumbers.push(i)

  return (
    <div className="flex min-h-full flex-col gap-4">
      {/* Barra escura do print: RELATÓRIO DE CONTRATOS + data de hoje */}
      <div className="flex items-center justify-between rounded-md bg-slate-800 px-4 py-3 text-white dark:bg-slate-900">
        <h1 className="text-sm font-semibold uppercase tracking-wide">Relatório de contratos</h1>
        <span className="text-sm tabular-nums">{today}</span>
      </div>

      {/* Linha de ferramentas */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-md border bg-background px-2 py-1">
          <span className="text-sm text-muted-foreground">Busca Rápida</span>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearch(search)
            }}
            placeholder="Cliente, contrato, telefone, observação…"
            className="h-7 w-56 border-0 shadow-none focus-visible:ring-0"
            aria-label="Busca rápida"
          />
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            aria-label="Pesquisar"
            onClick={() => handleSearch(search)}
          >
            <Search className="h-4 w-4" />
          </Button>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditing(null)
            setFormOpen(true)
          }}
        >
          <Plus className="mr-1 h-4 w-4" /> Novo
        </Button>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Upload className="mr-1 h-4 w-4" /> Exportação
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 p-2">
              <p className="mb-1 px-1 text-xs font-medium text-muted-foreground">
                Colunas do arquivo
              </p>
              {EXPORT_COLUMNS.map((c) => (
                <DropdownMenuCheckboxItem
                  key={c.key}
                  checked={exportCols.has(c.key)}
                  onCheckedChange={(v) =>
                    setExportCols((prev) => {
                      const next = new Set(prev)
                      if (v) next.add(c.key)
                      else next.delete(c.key)
                      return next
                    })
                  }
                >
                  {c.label}
                </DropdownMenuCheckboxItem>
              ))}
              <p className="mb-1 mt-2 px-1 text-xs font-medium text-muted-foreground">Formato</p>
              <Select value={exportFormat} onValueChange={setExportFormat}>
                <SelectTrigger className="h-8 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPORT_DELIMITERS.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" className="mt-2 w-full" onClick={doExport}>
                Exportar
              </Button>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" size="sm" onClick={() => handleSearch(search)}>
            Pesquisar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              toast({
                title: 'Gerar recibos',
                description:
                  selected.size > 0
                    ? `${selected.size} contrato(s) selecionado(s).`
                    : 'Selecione pelo menos um contrato na lista.',
              })
            }
          >
            Gerar Recibos
          </Button>
        </div>
      </div>

      {/* Tabela */}
      <div className="overflow-x-auto rounded-md border bg-background">
        <table className="w-full min-w-[1100px] border-collapse text-sm">
          <thead>
            <tr className="bg-muted/60 text-left">
              <th className="w-10 px-2 py-2">
                <Checkbox
                  aria-label="Selecionar todos os contratos da página"
                  checked={rows.length > 0 && selected.size === rows.length}
                  onCheckedChange={toggleAll}
                />
              </th>
              <th className="w-10 px-2 py-2" aria-label="Editar" />
              <th className="w-10 px-2 py-2" aria-label="Excluir" />
              <th className="px-2 py-2 font-medium">Contrato</th>
              <th className="px-2 py-2 font-medium">Situação</th>
              <th className="px-2 py-2 font-medium">Cliente</th>
              <th className="px-2 py-2 font-medium">Telefone</th>
              <th className="px-2 py-2 font-medium">Data</th>
              <th className="px-2 py-2 font-medium">Instalação</th>
              <th className="px-2 py-2 font-medium">Devolução</th>
              <th className="px-2 py-2 text-right font-medium">Diárias</th>
              <th className="px-2 py-2 text-right font-medium">Valor Diária</th>
              <th className="px-2 py-2 text-right font-medium">Total</th>
              <th className="px-2 py-2 text-right font-medium">Recibo $</th>
              <th className="px-2 py-2 font-medium">número</th>
              <th className="px-2 py-2 font-medium">Annotation</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={16} className="px-4 py-10 text-center text-muted-foreground">
                  <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
                  Carregando contratos…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={16} className="px-4 py-10 text-center text-muted-foreground">
                  {appliedSearch
                    ? `Nenhum contrato encontrado para "${appliedSearch}".`
                    : 'Nenhum contrato cadastrado ainda.'}
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="border-t hover:bg-muted/40">
                  <td className="px-2 py-2">
                    <Checkbox
                      aria-label={`Selecionar contrato ${r.numero}/${r.ano}`}
                      checked={selected.has(r.id)}
                      onCheckedChange={() => toggleRow(r.id)}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      aria-label={`Editar contrato ${r.numero}/${r.ano}`}
                      onClick={() => {
                        setEditing(r)
                        setFormOpen(true)
                      }}
                    >
                      <Pencil className="h-4 w-4 text-sky-600" />
                    </Button>
                  </td>
                  <td className="px-2 py-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      aria-label={`Excluir contrato ${r.numero}/${r.ano}`}
                      onClick={() => setDeleteTarget(r)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </td>
                  <td className="px-2 py-2 tabular-nums">
                    {r.numero && r.ano ? `${r.numero}/${r.ano}` : ''}
                  </td>
                  <td className="px-2 py-2">{r.situacao || ''}</td>
                  <td className="px-2 py-2">{clienteLabel(r)}</td>
                  <td className="px-2 py-2 tabular-nums">{r.telefone || ''}</td>
                  <td className="px-2 py-2 tabular-nums">{formatContractDate(r.data)}</td>
                  <td className="px-2 py-2 tabular-nums">
                    {formatContractDate(r.data_instalacao)}
                  </td>
                  <td className="px-2 py-2 tabular-nums">{formatContractDate(r.data_devolucao)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{r.diarias ?? ''}</td>
                  <td className="px-2 py-2 text-right tabular-nums">
                    {formatMoney(r.valor_diaria)}
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">{formatMoney(r.total)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{formatMoney(r.recibo)}</td>
                  <td className="px-2 py-2">{r.numero_recibo || ''}</td>
                  <td className="max-w-[280px] truncate px-2 py-2" title={r.observacao || ''}>
                    {r.observacao || ''}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Rodapé: Visualizar + paginação + contador */}
      <div className="flex flex-wrap items-center gap-3 rounded-md border bg-background px-3 py-2 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Visualizar</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => {
              setPage(1)
              setPageSize(Number(v))
            }}
          >
            <SelectTrigger className="h-8 w-[76px]" aria-label="Registros por página">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_OPTIONS.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label="Primeira página"
            disabled={page === 1}
            onClick={() => setPage(1)}
          >
            <ChevronFirst className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label="Página anterior"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          {pageNumbers.map((n) => (
            <Button
              key={n}
              variant={n === page ? 'default' : 'ghost'}
              size="icon"
              className={cn('h-8 w-8', n === page && 'pointer-events-none')}
              aria-label={`Página ${n}`}
              aria-current={n === page ? 'page' : undefined}
              onClick={() => setPage(n)}
            >
              {n}
            </Button>
          ))}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label="Próxima página"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label="Última página"
            disabled={page >= totalPages}
            onClick={() => setPage(totalPages)}
          >
            <ChevronLast className="h-4 w-4" />
          </Button>
        </div>
        <span className="tabular-nums text-muted-foreground">
          [{(page - 1) * pageSize + 1} a {Math.min(page * pageSize, totalItems)} de {totalItems}]
        </span>
      </div>

      {/* Formulário de contrato (novo/editar) */}
      <ContractFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={handleSaved}
        contract={editing}
      />

      {/* Exclusão com senha (padrão de contatos) */}
      <ContractDeleteDialog
        contract={deleteTarget}
        open={deleteTarget !== null}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null)
        }}
        onDeleted={handleDeleted}
      />
    </div>
  )
}
