import { AlignJustify, ChevronDown } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { cn } from '@/lib/utils'
import {
  formatTaskDateTime,
  initialsOf,
  isOverdue,
  userLabel,
  type Task,
} from '@/lib/tasks/tasks-service'

export type TaskSortDir = 'asc' | 'desc'

const SORT_LABELS: Record<TaskSortDir, string> = {
  desc: 'Mais recentes primeiro',
  asc: 'Mais antigas primeiro',
}

interface TaskTableProps {
  rows: Task[]
  selected: Set<string>
  onToggleRow: (id: string, checked: boolean) => void
  onToggleAll: (checked: boolean) => void
  sortDir: TaskSortDir
  onSortChange: (dir: TaskSortDir) => void
}

/** Tabela "Lista" de tarefas no padrão do print Bitrix24. */
export function TaskTable({
  rows,
  selected,
  onToggleRow,
  onToggleAll,
  sortDir,
  onSortChange,
}: TaskTableProps) {
  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id))
  const someChecked = !allChecked && rows.some((r) => selected.has(r.id))

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-10">
            <Checkbox
              checked={allChecked ? true : someChecked ? 'indeterminate' : false}
              onCheckedChange={(v) => onToggleAll(v === true)}
              aria-label="Selecionar todas as tarefas da página"
            />
          </TableHead>
          <TableHead className="min-w-[220px]">Nome</TableHead>
          <TableHead className="bg-sky-50 text-center dark:bg-sky-950/40">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 font-medium"
                  aria-label={`Ordenar por atividade: ${SORT_LABELS[sortDir]}`}
                >
                  Atividade
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="center">
                <DropdownMenuRadioGroup
                  value={sortDir}
                  onValueChange={(v) => onSortChange(v as TaskSortDir)}
                >
                  <DropdownMenuRadioItem value="desc">{SORT_LABELS.desc}</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="asc">{SORT_LABELS.asc}</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </TableHead>
          <TableHead>Prazo final</TableHead>
          <TableHead>Criado por</TableHead>
          <TableHead>Responsável</TableHead>
          <TableHead>Projeto</TableHead>
          <TableHead>Marcadores</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow>
            <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
              Nenhuma tarefa encontrada.
            </TableCell>
          </TableRow>
        ) : (
          rows.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              checked={selected.has(task.id)}
              onToggle={onToggleRow}
            />
          ))
        )}
      </TableBody>
    </Table>
  )
}

function UserCell({ label }: { label: string }) {
  if (label === '—') return <span className="text-muted-foreground">—</span>
  return (
    <div className="flex items-center gap-2">
      <Avatar className="h-7 w-7">
        <AvatarFallback className="text-xs">{initialsOf(label)}</AvatarFallback>
      </Avatar>
      <span className="truncate">{label}</span>
    </div>
  )
}

function TaskRow({
  task,
  checked,
  onToggle,
}: {
  task: Task
  checked: boolean
  onToggle: (id: string, checked: boolean) => void
}) {
  const overdue = isOverdue(task)
  const done = task.status === 'concluida'
  const tags = (task.tags ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)

  return (
    <TableRow data-state={checked ? 'selected' : undefined}>
      <TableCell>
        <Checkbox
          checked={checked}
          onCheckedChange={(v) => onToggle(task.id, v === true)}
          aria-label={`Selecionar tarefa ${task.title}`}
        />
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <AlignJustify className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className={cn('font-medium', done && 'text-muted-foreground line-through')}>
            {task.title}
          </span>
        </div>
      </TableCell>
      <TableCell className="bg-sky-50 text-center text-sm dark:bg-sky-950/40">
        {formatTaskDateTime(task.updated)}
      </TableCell>
      <TableCell>
        {task.due_date ? (
          <span
            className={cn(
              'inline-flex whitespace-nowrap rounded-full border px-3 py-0.5 text-sm',
              overdue ? 'border-destructive text-destructive' : 'border-primary text-primary',
            )}
          >
            {formatTaskDateTime(task.due_date)}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell>
        <UserCell label={userLabel(task.expand?.created_by)} />
      </TableCell>
      <TableCell>
        <UserCell label={userLabel(task.expand?.responsible)} />
      </TableCell>
      <TableCell className="text-sm">{task.project || ''}</TableCell>
      <TableCell>
        <div className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <Badge key={tag} variant="outline" className="font-normal">
              {tag}
            </Badge>
          ))}
        </div>
      </TableCell>
    </TableRow>
  )
}
