import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { TitleBar } from '@/components/TitleBar'
import { Loader2, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import {
  Contract,
  NewContract,
  createContract,
  diariasFromDates,
  nextContractNumber,
  totalFromDiarias,
  updateContract,
} from '@/lib/crm/contracts-service'

/**
 * Formulário de contrato (cadastro/edição) em modal, no padrão TitleBar do
 * projeto (título azul-claro, X vermelho à direita). Cliente é buscável entre
 * os contatos existentes do tenant; diárias e total são pré-calculados a
 * partir das datas/valores, mas permanecem editáveis.
 */

const SITUACAO_OPTIONS = ['Ok', 'Pendente', 'Atrasado', 'Cancelado']

const contractFormSchema = z.object({
  numero: z.coerce.number().int().min(1, 'Informe o número do contrato'),
  ano: z.coerce.number().int().min(2000, 'Ano inválido').max(2100, 'Ano inválido'),
  situacao: z.string().min(1, 'Informe a situação'),
  cliente: z.string().optional(),
  telefone: z.string().max(40, 'Telefone muito longo').optional(),
  data: z.string().optional(),
  data_instalacao: z.string().optional(),
  data_devolucao: z.string().optional(),
  diariasAuto: z.boolean().optional(),
  diarias: z.coerce.number().int().min(0, 'Diárias inválidas').optional(),
  valor_diaria: z.coerce.number().min(0, 'Valor inválido').optional(),
  totalAuto: z.boolean().optional(),
  total: z.coerce.number().min(0, 'Total inválido').optional(),
  recibo: z.coerce.number().min(0, 'Valor inválido').optional(),
  numero_recibo: z.string().max(60, 'Muito longo').optional(),
  observacao: z.string().max(2000, 'Muito longo').optional(),
})

export type ContractFormValues = z.infer<typeof contractFormSchema>
/** Tipo de ENTRADA do form (antes do coerce do zod). */
export type ContractFormInput = z.input<typeof contractFormSchema>

interface ContractFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
  /** Contrato em edição (null = novo contrato). */
  contract?: Contract | null
}

const dateInput = (value?: string) => (value ? value.slice(0, 10) : '')

export function ContractFormDialog({
  open,
  onOpenChange,
  onSaved,
  contract,
}: ContractFormDialogProps) {
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [contacts, setContacts] = useState<{ id: string; name: string }[]>([])
  const [contactSearch, setContactSearch] = useState('')
  const [contactOpen, setContactOpen] = useState(false)
  const [numberTouched, setNumberTouched] = useState(false)

  // O schema usa z.coerce (entrada unknown → saída number): o useForm precisa
  // dos dois genéricos (input/transformed) para o resolver casar com o Control.
  const form = useForm<ContractFormInput, unknown, ContractFormValues>({
    resolver: zodResolver(contractFormSchema),
    defaultValues: {
      numero: 0,
      ano: new Date().getFullYear(),
      situacao: 'Ok',
      cliente: '',
      telefone: '',
      data: dateInput(new Date().toISOString()),
      data_instalacao: '',
      data_devolucao: '',
      diariasAuto: true,
      diarias: undefined,
      valor_diaria: undefined,
      totalAuto: true,
      total: undefined,
      recibo: undefined,
      numero_recibo: '',
      observacao: '',
    },
  })

  const diariasAuto = form.watch('diariasAuto')
  const totalAuto = form.watch('totalAuto')
  const diariasValue = form.watch('diarias')
  const valorDiaria = form.watch('valor_diaria')
  const dataInstalacao = form.watch('data_instalacao')
  const dataDevolucao = form.watch('data_devolucao')

  // Carrega contatos do tenant (cliente buscável) quando o modal abre.
  useEffect(() => {
    if (!open) return
    let active = true
    const load = async () => {
      try {
        const filter = contactSearch.trim()
          ? `name ~ "${contactSearch.trim().replace(/"/g, '\\"')}"`
          : undefined
        const res = await pb.collection('contacts').getList(1, 20, {
          filter,
          sort: 'name',
        })
        if (active) {
          setContacts(res.items.map((c) => ({ id: c.id, name: c.get('name') || c.id })))
        }
      } catch (_) {
        if (active) setContacts([])
      }
    }
    const t = setTimeout(load, 250)
    return () => {
      active = false
      clearTimeout(t)
    }
  }, [open, contactSearch])

  // Preenche o formulário ao abrir: edição carrega o contrato; novo contrato
  // sugere o próximo número livre.
  useEffect(() => {
    if (!open) return
    setNumberTouched(!!contract)
    if (contract) {
      form.reset({
        numero: contract.numero ?? 0,
        ano: contract.ano ?? new Date().getFullYear(),
        situacao: contract.situacao || 'Ok',
        cliente: contract.cliente || '',
        telefone: contract.telefone || '',
        data: dateInput(contract.data),
        data_instalacao: dateInput(contract.data_instalacao),
        data_devolucao: dateInput(contract.data_devolucao),
        diariasAuto: false,
        diarias: contract.diarias,
        valor_diaria: contract.valor_diaria,
        totalAuto: false,
        total: contract.total,
        recibo: contract.recibo,
        numero_recibo: contract.numero_recibo || '',
        observacao: contract.observacao || '',
      })
    } else {
      form.reset({
        numero: 0,
        ano: new Date().getFullYear(),
        situacao: 'Ok',
        cliente: '',
        telefone: '',
        data: dateInput(new Date().toISOString()),
        data_instalacao: '',
        data_devolucao: '',
        diariasAuto: true,
        diarias: undefined,
        valor_diaria: undefined,
        totalAuto: true,
        total: undefined,
        recibo: undefined,
        numero_recibo: '',
        observacao: '',
      })
      nextContractNumber().then((n) => {
        if (!numberTouched && open) form.setValue('numero', n)
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, contract])

  // Recalcula diárias automaticamente quando as datas mudam (modo auto).
  useEffect(() => {
    if (!diariasAuto) return
    const d = diariasFromDates(dataInstalacao, dataDevolucao)
    form.setValue('diarias', d ?? undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diariasAuto, dataInstalacao, dataDevolucao])

  // Recalcula o total automaticamente (modo auto).
  useEffect(() => {
    if (!totalAuto) return
    const t = totalFromDiarias(
      typeof diariasValue === 'number' ? diariasValue : undefined,
      typeof valorDiaria === 'number' ? valorDiaria : undefined,
    )
    form.setValue('total', t ?? undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalAuto, diariasValue, valorDiaria])

  const onSubmit = form.handleSubmit(async (values: ContractFormValues) => {
    setSaving(true)
    try {
      const tenant = pb.authStore.record?.tenant as string | undefined
      if (!tenant) throw new Error('Tenant não encontrado para o usuário logado.')
      const payload: NewContract = {
        tenant,
        numero: values.numero,
        ano: values.ano,
        situacao: values.situacao,
        cliente: values.cliente || undefined,
        telefone: values.telefone || undefined,
        data: values.data || undefined,
        data_instalacao: values.data_instalacao || undefined,
        data_devolucao: values.data_devolucao || undefined,
        diarias: values.diarias ?? undefined,
        valor_diaria: values.valor_diaria ?? undefined,
        total: values.total ?? undefined,
        recibo: values.recibo ?? undefined,
        numero_recibo: values.numero_recibo || undefined,
        observacao: values.observacao || undefined,
      }
      if (contract) {
        await updateContract(contract.id, payload)
        toast({ title: 'Contrato atualizado', description: `${payload.numero}/${payload.ano}` })
      } else {
        await createContract(payload)
        toast({ title: 'Contrato criado', description: `${payload.numero}/${payload.ano}` })
      }
      onOpenChange(false)
      onSaved()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: contract ? 'Erro ao atualizar contrato' : 'Erro ao criar contrato',
        description: err instanceof Error ? err.message : 'Tente novamente.',
      })
    } finally {
      setSaving(false)
    }
  })

  return (
    <div
      className={cn('fixed inset-0 z-50 bg-black/50 p-4 sm:p-8', open ? 'block' : 'hidden')}
      role="dialog"
      aria-modal="true"
      aria-label={contract ? 'Editar contrato' : 'Novo contrato'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onOpenChange(false)
      }}
    >
      <div className="mx-auto mt-6 flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-lg border bg-background shadow-lg">
        <TitleBar
          title={contract ? 'Editar contrato' : 'Novo contrato'}
          onClose={() => onOpenChange(false)}
        />
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <Form {...form}>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <FormField
                  control={form.control}
                  name="numero"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Número</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          inputMode="numeric"
                          {...field}
                          value={String(field.value ?? '')}
                          onChange={(e) => {
                            setNumberTouched(true)
                            field.onChange(e)
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="ano"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ano</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          inputMode="numeric"
                          {...field}
                          value={String(field.value ?? '')}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="situacao"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Situação</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {SITUACAO_OPTIONS.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="cliente"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cliente</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || undefined}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Buscar cliente…" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <div className="flex items-center gap-2 px-2 pb-2 pt-1">
                            <Search className="h-4 w-4 text-muted-foreground" />
                            <Input
                              value={contactSearch}
                              onChange={(e) => setContactSearch(e.target.value)}
                              placeholder="Buscar cliente por nome"
                              className="h-8"
                              aria-label="Buscar cliente"
                            />
                          </div>
                          {contacts.length === 0 ? (
                            <div className="px-2 py-3 text-sm text-muted-foreground">
                              Nenhum contato encontrado
                            </div>
                          ) : (
                            contacts.map((c) => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.name}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="telefone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefone</FormLabel>
                      <FormControl>
                        <Input type="tel" {...field} value={String(field.value ?? '')} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <FormField
                  control={form.control}
                  name="data"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} value={String(field.value ?? '')} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="data_instalacao"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Instalação</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} value={String(field.value ?? '')} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="data_devolucao"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Devolução</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <FormItem>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="diarias-auto"
                      checked={diariasAuto}
                      onCheckedChange={(v) => form.setValue('diariasAuto', v === true)}
                    />
                    <FormLabel htmlFor="diarias-auto" className="text-sm font-normal">
                      Calcular diárias pelas datas
                    </FormLabel>
                  </div>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="numeric"
                      placeholder="Diárias"
                      disabled={diariasAuto}
                      {...form.register('diarias')}
                      value={String(diariasValue ?? '')}
                      aria-label="Diárias"
                    />
                  </FormControl>
                </FormItem>
                <FormField
                  control={form.control}
                  name="valor_diaria"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Valor diária</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          value={String(field.value ?? '')}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormItem>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="total-auto"
                      checked={totalAuto}
                      onCheckedChange={(v) => form.setValue('totalAuto', v === true)}
                    />
                    <FormLabel htmlFor="total-auto" className="text-sm font-normal">
                      Calcular total (diárias × valor)
                    </FormLabel>
                  </div>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Total"
                      disabled={totalAuto}
                      {...form.register('total')}
                      value={String(form.watch('total') ?? '')}
                      aria-label="Total"
                    />
                  </FormControl>
                </FormItem>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="recibo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Recibo $</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          value={String(field.value ?? '')}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="numero_recibo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Número do recibo</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="observacao"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observação</FormLabel>
                    <FormControl>
                      <textarea
                        className="flex min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={saving}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {contract ? 'Salvar alterações' : 'Criar contrato'}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </div>
  )
}
