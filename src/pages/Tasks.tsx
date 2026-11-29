import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
import { ListTodo } from 'lucide-react'
import { TitleBar } from '@/components/TitleBar'
import { TaskCreateDialog } from '@/components/tasks/TaskCreateDialog'
import { TaskTable, type TaskSortDir } from '@/components/tasks/TaskTable'
import { TaskTableFooter, type BulkAction } from '@/components/tasks/TaskTableFooter'
import { TaskToolbar } from '@/components/tasks/TaskToolbar'
import { useToast } from '@/hooks/use-toast'
import {
  deleteTasks,
  isOverdue,
  listTasks,
  setTasksStatus,
  timeOf,
  type Task,
} from '@/lib/tasks/tasks-service'

const DEFAULT_PER_PAGE = 50

/** Página "Minhas Tarefas" (/tarefas): lista com busca, filtro, seleção e ações em massa. */
export default function Tasks() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [onlyOpen, setOnlyOpen] = useState(true)
  const [sortDir, setSortDir] = useState<TaskSortDir>('desc')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(DEFAULT_PER_PAGE)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<string[] | null>(null)

  const reload = useCallback(async () => {
    try {
      setTasks(await listTasks())
      setLoadError(null)
    } catch (err: any) {
      setLoadError(err?.message || 'Não foi possível carregar as tarefas.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  // Lista visível: filtro de status + pesquisa por título + ordenação por atividade.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = tasks.filter(
      (t) =>
        (!onlyOpen || t.status === 'em_andamento') && (!q || t.title.toLowerCase().includes(q)),
    )
    return list.sort((a, b) =>
      sortDir === 'desc'
        ? timeOf(b.updated) - timeOf(a.updated)
        : timeOf(a.updated) - timeOf(b.updated),
    )
  }, [tasks, query, onlyOpen, sortDir])

  const pages = Math.max(1, Math.ceil(filtered.length / perPage))
  const currentPage = Math.min(page, pages)
  const rows = filtered.slice((currentPage - 1) * perPage, currentPage * perPage)

  const selectedIds = filtered.filter((t) => selected.has(t.id)).map((t) => t.id)
  const overdueCount = tasks.filter((t) => isOverdue(t)).length

  const toggleRow = (id: string, checked: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const toggleAll = (checked: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const t of rows) {
        if (checked) next.add(t.id)
        else next.delete(t.id)
      }
      return next
    })
  }

  const runAction = async (work: () => Promise<void>, successTitle: string) => {
    setBusy(true)
    try {
      await work()
      toast({ title: successTitle })
      setSelected(new Set())
      await reload()
    } catch (err: any) {
      toast({
        title: 'Erro ao aplicar ação',
        description: err?.message,
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleApply = (action: BulkAction, applyToAll: boolean) => {
    const targets = applyToAll ? filtered.map((t) => t.id) : selectedIds
    if (targets.length === 0) return
    if (action === 'delete') {
      setPendingDelete(targets)
      return
    }
    const status = action === 'complete' ? 'concluida' : 'em_andamento'
    const title = action === 'complete' ? 'Tarefas concluídas' : 'Tarefas reabertas'
    void runAction(() => setTasksStatus(targets, status), title)
  }

  const confirmDelete = () => {
    const ids = pendingDelete
    setPendingDelete(null)
    if (!ids) return
    void runAction(() => deleteTasks(ids), 'Tarefas excluídas')
  }

  return (
    <div className="space-y-4">
      <TitleBar
        title="Minhas Tarefas"
        fullBleed
        description="Organize e acompanhe as tarefas do time"
        icon={<ListTodo className="h-5 w-5" aria-hidden="true" />}
        onClose={() => navigate(-1)}
      />
      <TaskToolbar
        query={query}
        onQueryChange={(value) => {
          setQuery(value)
          setPage(1)
        }}
        onlyOpen={onlyOpen}
        onOnlyOpenChange={(value) => {
          setOnlyOpen(value)
          setPage(1)
        }}
        onCreate={() => setCreateOpen(true)}
        overdueCount={overdueCount}
        commentsCount={0}
      />

      <div className="overflow-hidden rounded-lg border bg-card text-card-foreground shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-muted-foreground">Carregando tarefas…</p>
        ) : loadError ? (
          <p role="alert" className="p-6 text-sm text-destructive">
            {loadError}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <TaskTable
              rows={rows}
              selected={selected}
              onToggleRow={toggleRow}
              onToggleAll={toggleAll}
              sortDir={sortDir}
              onSortChange={setSortDir}
            />
          </div>
        )}
        <TaskTableFooter
          selectedCount={selectedIds.length}
          totalCount={filtered.length}
          pages={pages}
          page={currentPage}
          perPage={perPage}
          busy={busy}
          onPageChange={setPage}
          onPerPageChange={(n) => {
            setPerPage(n)
            setPage(1)
          }}
          onApply={handleApply}
        />
      </div>

      <TaskCreateDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={reload} />

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir tarefas?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.length} tarefa(s) serão excluídas permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
