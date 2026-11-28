import pb from '@/lib/pocketbase/client'

/**
 * Acesso às tarefas (coleção `tasks` no PocketBase). O isolamento por tenant
 * está nas regras da coleção; este módulo só lê e escreve pelo cliente pb.
 */

export type TaskStatus = 'em_andamento' | 'concluida'

export interface TaskUserRef {
  id: string
  name?: string
  email?: string
}

export interface Task {
  id: string
  tenant: string
  title: string
  description?: string
  due_date?: string
  status: TaskStatus
  created_by?: string
  responsible?: string
  project?: string
  tags?: string
  created: string
  updated: string
  expand?: {
    created_by?: TaskUserRef
    responsible?: TaskUserRef
  }
}

export interface NewTask {
  tenant: string
  title: string
  due_date?: string
  status: TaskStatus
  created_by: string
  responsible: string
  project?: string
  tags?: string
}

const COLLECTION = 'tasks'

export async function listTasks(): Promise<Task[]> {
  return pb.collection(COLLECTION).getFullList<Task>({
    sort: '-updated',
    expand: 'created_by,responsible',
  })
}

export async function createTask(data: NewTask): Promise<Task> {
  return pb.collection(COLLECTION).create<Task>(data)
}

export async function setTasksStatus(ids: string[], status: TaskStatus): Promise<void> {
  await Promise.all(ids.map((id) => pb.collection(COLLECTION).update(id, { status })))
}

/** Usuários do tenant (a regra de listagem da coleção users restringe ao tenant). */
export async function listTenantUsers(): Promise<TaskUserRef[]> {
  return pb.collection('users').getFullList<TaskUserRef>({ sort: 'name' })
}

export async function deleteTasks(ids: string[]): Promise<void> {
  await Promise.all(ids.map((id) => pb.collection(COLLECTION).delete(id)))
}

/** Atrasada = prazo final já passou e a tarefa não está concluída. */
export function isOverdue(task: Task, now: number = Date.now()): boolean {
  if (task.status === 'concluida' || !task.due_date) return false
  const time = parseDate(task.due_date)?.getTime() ?? NaN
  return !Number.isNaN(time) && time < now
}

/** PocketBase devolve "2024-01-01 10:00:00.000Z": normaliza o separador para ISO. */
export function parseDate(value?: string): Date | null {
  if (!value) return null
  const date = new Date(value.replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? null : date
}

export function timeOf(value?: string): number {
  return parseDate(value)?.getTime() ?? 0
}

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
})

/** Formata data/hora no padrão do print: "3 de dezembro, 19:00". */
export function formatTaskDateTime(value?: string): string {
  if (!value) return '—'
  const date = parseDate(value)
  if (!date) return '—'
  return dateTimeFormatter.format(date)
}

export function userLabel(ref?: TaskUserRef): string {
  return ref?.name || ref?.email || '—'
}

export function initialsOf(label: string): string {
  const clean = label.trim()
  return clean ? clean.slice(0, 2).toUpperCase() : '?'
}

/** Converte o valor de um input datetime-local (hora local) para ISO UTC. */
export function localInputToIso(value: string): string | undefined {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}
