import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import {
  createTask,
  listTenantUsers,
  localInputToIso,
  userLabel,
  type TaskUserRef,
} from '@/lib/tasks/tasks-service'

interface TaskCreateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: () => void
}

/** Normaliza "a, b ,c" para "a, b, c" (marcadores são texto separado por vírgula). */
function normalizeTags(value: string): string {
  return value
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .join(', ')
}

/** Formulário de criação de tarefa (botão "+ Criar"). */
export function TaskCreateDialog({ open, onOpenChange, onCreated }: TaskCreateDialogProps) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [users, setUsers] = useState<TaskUserRef[]>([])
  const [title, setTitle] = useState('')
  const [responsible, setResponsible] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [project, setProject] = useState('')
  const [tags, setTags] = useState('')
  const [saving, setSaving] = useState(false)

  const userId = user?.id
  const userName = user?.name

  // Ao abrir: limpa o formulário e carrega os colegas do tenant como responsáveis.
  useEffect(() => {
    if (!open || !userId) return
    setTitle('')
    setDueDate('')
    setProject('')
    setTags('')
    setResponsible(userId)
    let active = true
    const self: TaskUserRef = { id: userId, name: userName }
    listTenantUsers()
      .then((list) => {
        if (!active) return
        setUsers(list.some((u) => u.id === userId) ? list : [self, ...list])
      })
      .catch(() => {
        if (active) setUsers([self])
      })
    return () => {
      active = false
    }
  }, [open, userId, userName])

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!user?.tenant || !userId) {
      toast({ title: 'Erro', description: 'Usuário sem tenant vinculado.', variant: 'destructive' })
      return
    }
    if (!title.trim()) {
      toast({
        title: 'Atenção',
        description: 'O título da tarefa é obrigatório.',
        variant: 'destructive',
      })
      return
    }
    setSaving(true)
    try {
      await createTask({
        tenant: user.tenant,
        title: title.trim(),
        due_date: localInputToIso(dueDate),
        status: 'em_andamento',
        created_by: userId,
        responsible: responsible || userId,
        project: project.trim() || undefined,
        tags: normalizeTags(tags) || undefined,
      })
      toast({ title: 'Tarefa criada', description: 'A tarefa foi salva com sucesso.' })
      onOpenChange(false)
      onCreated()
    } catch (err: any) {
      toast({ title: 'Erro ao salvar', description: err?.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nova tarefa</DialogTitle>
          <DialogDescription>Preencha os dados da tarefa e salve.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="task-title">Título</Label>
            <Input
              id="task-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={255}
              autoComplete="off"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="task-responsible">Responsável</Label>
            <Select value={responsible} onValueChange={setResponsible}>
              <SelectTrigger id="task-responsible">
                <SelectValue placeholder="Selecione o responsável" />
              </SelectTrigger>
              <SelectContent>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {userLabel(u)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="task-due">Prazo final</Label>
            <Input
              id="task-due"
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="task-project">Projeto</Label>
            <Input
              id="task-project"
              value={project}
              onChange={(e) => setProject(e.target.value)}
              maxLength={255}
              autoComplete="off"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="task-tags">Marcadores</Label>
            <Input
              id="task-tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Separe por vírgula"
              maxLength={500}
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
