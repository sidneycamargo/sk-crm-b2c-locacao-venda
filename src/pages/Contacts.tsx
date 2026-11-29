import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/PasswordInput'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TitleBar } from '@/components/TitleBar'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { useRealtime } from '@/hooks/use-realtime'
import { getBackendProvider, getDataProvider } from '@/lib/data'
import pb from '@/lib/pocketbase/client'
import { formatPhoneBR } from '@/lib/masks'
import { formatCpfCnpj } from '@/pages/contato/use-duplicate-cpf'
import type { Contact } from '@/lib/data/types'

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100]

/** Campos de contato pesquisados pela busca "por qualquer campo" (schema real). */
const SEARCH_FIELDS = [
  'name',
  'email',
  'phone',
  'cpf_cnpj',
  'document_number',
  'endereco',
  'numero',
  'complemento',
  'bairro',
  'cidade',
  'estado',
  'cep',
  'nacionalidade',
  'profissao',
  'sexo',
  'estado_civil',
  'type',
  'source',
] as const

function escapeFilter(v: string) {
  return v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

/**
 * Consulta de clientes (Bitrix24): barra de título azul clara, botão verde
 * "+ Criar" abrindo o cadastro, busca por qualquer campo, seletor de
 * quantidade por página (10/20/50/100) e ações Editar/Excluir por linha.
 * Exclusão é lógica (soft delete) e exige a senha do usuário logado.
 */
export default function Contacts() {
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const dataProvider = getDataProvider()
  const isPocketBase = getBackendProvider() === 'pocketbase'

  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [items, setItems] = useState<Contact[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState<Contact | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebounced(search)
      setPage(1)
    }, 350)
    return () => window.clearTimeout(t)
  }, [search])

  useEffect(() => {
    setPage(1)
  }, [pageSize])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (isPocketBase) {
        const filters: string[] = ['deleted = false']
        if (debounced.trim()) {
          const term = escapeFilter(debounced.trim())
          const termDigits = term.replace(/\D/g, '')
          const parts = SEARCH_FIELDS.map((f) => `${f} ~ "${term}"`)
          if (termDigits.length >= 3) {
            parts.push(`cpf_cnpj ~ "${termDigits}"`, `phone ~ "${termDigits}"`)
          }
          filters.push(`(${parts.join(' || ')})`)
        }
        const res = await pb.collection('contacts').getList(page, pageSize, {
          filter: filters.join(' && '),
          sort: '-updated',
        })
        setItems(res.items as unknown as Contact[])
        setTotal(res.totalItems)
      } else {
        // Contrato data (types.ts): listContacts já é paginado e aceita filtro.
        const res = await dataProvider.listContacts({
          page,
          perPage: pageSize,
          sort: '-updated',
          filter: debounced.trim() ? `name ~ "${escapeFilter(debounced.trim())}"` : undefined,
        })
        setItems(res.items)
        setTotal(res.totalItems)
      }
    } catch (err: any) {
      toast({
        title: 'Erro ao carregar contatos',
        description: err?.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [isPocketBase, debounced, page, pageSize, dataProvider, toast])

  useEffect(() => {
    void load()
  }, [load])

  useRealtime(isPocketBase ? 'contacts' : '', () => {
    void load()
  })

  const refresh = () => void load()

  // X vermelho: fecha a consulta voltando para a tela anterior; sem histórico, vai para a home.
  const handleClose = useCallback(() => {
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      navigate('/')
    }
  }, [navigate])

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1
  const rangeEnd = Math.min(total, page * pageSize)

  // Remove o registro excluído da lista local (a tela carrega direto do
  // PocketBase, sem cache de react-query — o provider não estava montado).
  const handleDeleted = useCallback((record: { id?: string; softDeleted?: string }) => {
    const removedId = record.id ?? record.softDeleted
    if (!removedId) return
    setItems((prev) => prev.filter((c) => c.id !== removedId))
    setTotal((prev) => Math.max(0, prev - 1))
  }, [])

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      <TitleBar
        title="Clientes"
        fullBleed
        icon={<Users className="h-5 w-5" aria-hidden="true" />}
        onClose={handleClose}
        closeLabel="Fechar consulta de clientes"
      />

      {/* Barra de ações: criar, busca por qualquer campo e page size */}
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild className="bg-green-600 text-white hover:bg-green-700">
          <Link to="/contatos/novo">
            <Plus className="mr-1 h-4 w-4" aria-hidden="true" /> Criar
          </Link>
        </Button>
        <div className="relative w-full sm:w-72">
          <Search
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por qualquer campo"
            aria-label="Buscar contatos por qualquer campo"
            className="pl-9 pr-8 rounded-full"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <label className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
          <span>Registros por página</span>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="rounded-md border bg-card px-2 py-1.5 text-foreground"
            aria-label="Registros por página"
          >
            {PAGE_SIZE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Lista de clientes */}
      <Card className="overflow-hidden py-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>CPF/CNPJ</TableHead>
                <TableHead>WhatsApp / E-mail</TableHead>
                <TableHead>Cidade</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin" aria-hidden="true" />
                    Carregando…
                  </TableCell>
                </TableRow>
              )}
              {!loading && items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    Nenhum cliente encontrado.
                  </TableCell>
                </TableRow>
              )}
              {!loading &&
                items.map((contact) => (
                  <ContactRow
                    key={contact.id}
                    contact={contact}
                    currentUserId={user?.id}
                    onDeleted={handleDeleted}
                    onRequestDelete={setDeleting}
                  />
                ))}
            </TableBody>
          </Table>
        </div>

        {/* Paginação */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-sm text-muted-foreground">
          <span>
            Exibindo {rangeStart}–{rangeEnd} de {total} clientes
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Página anterior"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <span className="px-2 text-sm">
              Página {page} de {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Próxima página"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </Card>

      <DeleteContactDialog
        contact={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={handleDeleted}
      />
    </div>
  )
}

interface ContactRowProps {
  contact: Contact
  currentUserId?: string
  onDeleted: (record: { id: string }) => void
  onRequestDelete: (contact: Contact) => void
}

function ContactRow({ contact, onDeleted, onRequestDelete }: ContactRowProps) {
  const whatsapp = contact.phone || contact.extra_phones?.[0]?.value || ''
  const email = contact.email || contact.extra_emails?.[0]?.value || ''

  return (
    <TableRow className="hover:bg-muted/40">
      <TableCell>
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium">{contact.name || '(sem nome)'}</p>
            {contact.profissao ? (
              <p className="truncate text-xs text-muted-foreground">{contact.profissao}</p>
            ) : null}
          </div>
        </div>
      </TableCell>
      <TableCell className="whitespace-nowrap text-sm">
        {contact.cpf_cnpj ? formatCpfCnpj(contact.cpf_cnpj) : '—'}
      </TableCell>
      <TableCell className="whitespace-nowrap text-sm">
        <div className="flex flex-col">
          <span>{whatsapp ? formatPhoneBR(whatsapp) : '—'}</span>
          {email ? <span className="text-xs text-muted-foreground">{email}</span> : null}
        </div>
      </TableCell>
      <TableCell className="text-sm">{contact.cidade || '—'}</TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1">
          <Button asChild variant="ghost" size="sm" className="h-8 text-primary">
            <Link to={`/contatos/novo?id=${contact.id}`} aria-label={`Editar ${contact.name}`}>
              <Pencil className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Editar
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-destructive hover:text-destructive"
            onClick={() => onRequestDelete(contact)}
            aria-label={`Excluir ${contact.name}`}
          >
            <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Excluir
          </Button>
        </div>
      </TableCell>
    </TableRow>
  )
}

interface DeleteContactDialogProps {
  contact: Contact | null
  onClose: () => void
  onDeleted: (record: { id: string }) => void
}

/**
 * Exclusão de contato: exige a senha do usuário logado ("senha superior" no
 * pedido). O backend pocketbase/hooks/contacts_audit.js valida a senha e
 * executa o soft delete (nunca remoção física).
 */
function DeleteContactDialog({ contact, onClose, onDeleted }: DeleteContactDialogProps) {
  const { toast } = useToast()
  const [password, setPassword] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (contact) {
      setPassword('')
      setError('')
      setConfirming(false)
    }
  }, [contact])

  const handleConfirm = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!contact || !password) return
    setConfirming(true)
    setError('')
    try {
      const record = await deleteContactWithPassword(contact.id, password)
      toast({
        title: 'Cliente excluído',
        description:
          'O registro saiu da lista e continua no banco (exclusão lógica). A limpeza definitiva é restrita ao administrador.',
      })
      onDeleted({ id: record.softDeleted })
      onClose()
    } catch (err: any) {
      setError(err?.message || 'Não foi possível excluir.')
    } finally {
      setConfirming(false)
    }
  }

  return (
    <Dialog open={contact !== null} onOpenChange={(o) => !o && onClose()}>
      {contact && (
        <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
              Excluir cliente
            </DialogTitle>
            <DialogDescription>
              Para excluir <span className="font-semibold">{contact.name || 'este cliente'}</span>,
              confirme com a sua senha de acesso. A exclusão é lógica: o registro permanece no banco
              e só o administrador pode limpá-lo definitivamente.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirm} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="delete-contact-password">Sua senha</Label>
              <PasswordInput
                id="delete-contact-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                autoFocus
              />
              {error ? (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" variant="destructive" disabled={confirming || !password}>
                {confirming && <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />}
                Confirmar exclusão
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>
  )
}

/** Exclusão com senha via hook server-side (valida senha + soft delete). */
async function deleteContactWithPassword(contactId: string, password: string) {
  const token = pb.authStore.token
  const res = await fetch(`${pb.baseURL}/backend/v1/contacts/delete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token,
    },
    body: JSON.stringify({ contactId, password }),
  })
  if (!res.ok) {
    let message = 'Não foi possível excluir o cliente.'
    try {
      const data = await res.json()
      message = data?.message || message
      const fieldErrors = data?.fieldErrors || {}
      for (const key of Object.keys(fieldErrors)) {
        if (fieldErrors[key]?.message) {
          message = fieldErrors[key].message
          break
        }
      }
    } catch (_) {
      // mantém mensagem padrão
    }
    throw new Error(message)
  }
  return (await res.json()) as { ok: boolean; softDeleted: string }
}
