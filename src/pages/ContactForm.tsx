import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Loader2, Mail, MapPin, Phone, Save, ShoppingBag, UserRound } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import { getDataProvider } from '@/lib/data'
import type { NewContact } from '@/lib/data/types'

import {
  contactFormSchema,
  EMPTY_CONTACT_FORM,
  validateEmailEntry,
  validatePhoneEntry,
  validateVendaEntry,
  type ContactFormSchema,
  type ContactFormValues,
  type EmailEntry,
  type PhoneEntry,
  type VendasEntry,
} from '@/lib/crm/contact-form-schema'
import {
  ClienteFields,
  DocumentoFields,
  EnderecoFields,
  VendasFields,
} from './contato/form-sections'
import { EmailsFields, PhonesFields } from './contato/form-lists'
import { FormSection } from './contato/form-fields'

type TabKey = 'cliente' | 'endereco' | 'vendas' | 'telefones' | 'emails'

const TABS: { key: TabKey; label: string; icon: typeof UserRound }[] = [
  { key: 'cliente', label: 'Cliente', icon: UserRound },
  { key: 'endereco', label: 'Endereço', icon: MapPin },
  { key: 'vendas', label: 'Vendas', icon: ShoppingBag },
  { key: 'telefones', label: 'Telefones', icon: Phone },
  { key: 'emails', label: 'E-mails', icon: Mail },
]

const INITIAL_PHONES: PhoneEntry[] = [{ value: '', label: 'Pessoal' }]
const INITIAL_EMAILS: EmailEntry[] = [{ value: '', label: 'Pessoal' }]

type CepStatus = 'idle' | 'loading' | 'notFound'

export default function ContactForm() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { user } = useAuth()
  const provider = useMemo(() => getDataProvider(), [])

  const [tab, setTab] = useState<TabKey>('cliente')
  const [phones, setPhones] = useState<PhoneEntry[]>(INITIAL_PHONES)
  const [emails, setEmails] = useState<EmailEntry[]>(INITIAL_EMAILS)
  const [listErrors, setListErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [cepStatus, setCepStatus] = useState<CepStatus>('idle')
  const searchedCep = useRef('')

  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(contactFormSchema),
    defaultValues: EMPTY_CONTACT_FORM,
    mode: 'onSubmit',
  })

  const values = watch() as ContactFormValues
  const set = (key: keyof ContactFormValues, v: string | VendasEntry[]) =>
    setValue(key, v as never, { shouldValidate: false })

  // ViaCEP: busca o endereço quando o CEP completa 8 dígitos (ou ao sair do campo)
  // e preenche rua, bairro, cidade e UF automaticamente.
  const fillFromCep = async (raw: string) => {
    const cep = raw.replace(/\D/g, '')
    if (cep.length !== 8 || searchedCep.current === cep) return
    searchedCep.current = cep
    setCepStatus('loading')
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
      const data = (await res.json()) as {
        erro?: boolean | string
        logradouro?: string
        bairro?: string
        localidade?: string
        uf?: string
      }
      if (!res.ok || data.erro) throw new Error('CEP não encontrado')
      setValue('endereco', data.logradouro ?? '')
      setValue('bairro', data.bairro ?? '')
      setValue('cidade', data.localidade ?? '')
      setValue('estado', data.uf ?? '')
      setCepStatus('idle')
    } catch {
      setCepStatus('notFound')
    }
  }

  const handleCepChange = (v: string) => {
    set('cep', v)
    if (v.replace(/\D/g, '').length === 8) {
      void fillFromCep(v)
    } else if (cepStatus === 'notFound') {
      // o usuário corrigiu o CEP: limpa o erro enquanto digita o novo
      setCepStatus('idle')
      searchedCep.current = ''
    }
  }

  const handleCepBlur = () => {
    void fillFromCep(values.cep)
  }

  const onInvalid = (formErrors: typeof errors) => {
    const collected: Record<string, string> = {}
    for (const [key, value] of Object.entries(formErrors)) {
      if (value && typeof value === 'object' && 'message' in value) {
        collected[key] = (value as { message: string }).message
      }
    }
    setListErrors({})
    const firstTab = (Object.keys(collected)[0] ?? 'cliente') as TabKey
    setTab(TABS.some((t) => t.key === firstTab) ? firstTab : 'cliente')
    toast({
      variant: 'destructive',
      title: 'Revise o formulário',
      description: Object.values(collected)[0] ?? 'Há campos inválidos.',
    })
  }

  const onSubmit = async (form) => {
    // Validações das listas dinâmicas (telefones, e-mails, vendas)
    const listErrs: Record<string, string> = {}
    phones.forEach((p, i) => {
      const err = validatePhoneEntry(p)
      if (err) listErrs[`phone.${i}`] = err
    })
    emails.forEach((em, i) => {
      const err = validateEmailEntry(em)
      if (err) listErrs[`email.${i}`] = err
    })
    ;(form.vendas ?? []).forEach((v: VendasEntry, i: number) => {
      const err = validateVendaEntry(v)
      if (err) listErrs[`vendas.${i}`] = err
    })

    setListErrors(listErrs)
    if (Object.keys(listErrs).length > 0) {
      const firstKey = Object.keys(listErrs)[0]
      setTab(
        firstKey.startsWith('phone.')
          ? 'telefones'
          : firstKey.startsWith('email.')
            ? 'emails'
            : 'vendas',
      )
      toast({
        variant: 'destructive',
        title: 'Revise o formulário',
        description: Object.values(listErrs)[0],
      })
      return
    }

    const filledPhones = phones.filter((p) => p.value.replace(/\D/g, '').length > 0)
    const filledEmails = emails.filter((em) => em.value.trim() !== '')

    const payload: NewContact = {
      name: form.name.trim(),
      email: form.email.trim() || filledEmails[0]?.value.trim() || '',
      phone: form.whatsapp.replace(/\D/g, '') || filledPhones[0]?.value.replace(/\D/g, '') || '',
      type: form.organizacao,
      source: form.origemLead,
      cpf_cnpj: form.cpfCnpj.replace(/\D/g, ''),
      document_type: form.tipoDocumento,
      document_number: form.documento.trim(),
      sexo: form.sexo,
      data_nascimento: form.dataNascimento || undefined,
      estado_civil: form.estadoCivil,
      nacionalidade: form.nacionalidade,
      profissao: form.profissao,
      endereco: form.endereco.trim(),
      numero: form.numero.trim(),
      complemento: form.complemento.trim(),
      bairro: form.bairro.trim(),
      cidade: form.cidade.trim(),
      estado: form.estado,
      cep: form.cep.replace(/\D/g, ''),
      extra_phones: filledPhones.map((p) => ({ value: p.value, label: p.label })),
      extra_emails: filledEmails.map((em) => ({ value: em.value.trim(), label: em.label })),
      vendas: (form.vendas ?? []).map((v) => ({ origem: v.origem, valor: v.valor })),
      tenant: String(user?.tenant ?? ''),
    }

    setSaving(true)
    try {
      const created = await provider.createContact(payload)
      toast({
        title: 'Contato salvo!',
        description: `${created.name} foi adicionado à lista de contatos.`,
      })
      navigate('/contatos')
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar',
        description: err instanceof Error ? err.message : 'Tente novamente em instantes.',
      })
    } finally {
      setSaving(false)
    }
  }

  const sectionProps = {
    values,
    errors: Object.fromEntries(
      Object.entries(errors).map(([k, v]) => [
        k,
        (v as { message?: string } | undefined)?.message ?? '',
      ]),
    ) as Record<string, string>,
    set,
  }

  return (
    <div className="min-h-dvh bg-muted/30">
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex items-start gap-3">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0 rounded-full"
            aria-label="Voltar para a lista de contatos"
          >
            <Link to="/contatos">
              <ArrowLeft aria-hidden className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Novo cliente
            </h1>
            <p className="text-sm text-muted-foreground">
              Preencha os dados do contato — você pode voltar e editar depois.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate>
          <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)}>
            <TabsList className="mb-4 flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-muted p-1">
              {TABS.map(({ key, label, icon: Icon }) => (
                <TabsTrigger
                  key={key}
                  value={key}
                  className="flex-1 gap-1.5 rounded-lg px-3 py-2 text-xs font-medium sm:text-sm"
                >
                  <Icon aria-hidden className="h-4 w-4" />
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="cliente" className="mt-0 space-y-4">
              <FormSection
                title="Dados do cliente"
                description="Informações pessoais, contato e documentos"
                icon={UserRound}
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <ClienteFields {...sectionProps} />
                  <DocumentoFields {...sectionProps} />
                </div>
              </FormSection>
            </TabsContent>
            <TabsContent value="endereco" className="mt-0 space-y-4">
              <FormSection
                title="Endereço"
                description="Endereço residencial ou comercial"
                icon={MapPin}
              >
                <EnderecoFields
                  {...sectionProps}
                  cepStatus={cepStatus}
                  onCepChange={handleCepChange}
                  onCepBlur={handleCepBlur}
                />
              </FormSection>
            </TabsContent>
            <TabsContent value="vendas" className="mt-0 space-y-4">
              <VendasFields {...sectionProps} />
            </TabsContent>
            <TabsContent value="telefones" className="mt-0">
              <PhonesFields
                {...sectionProps}
                phones={phones}
                listErrors={listErrors}
                setPhones={setPhones}
              />
            </TabsContent>
            <TabsContent value="emails" className="mt-0">
              <EmailsFields
                {...sectionProps}
                emails={emails}
                listErrors={listErrors}
                setEmails={setEmails}
              />
            </TabsContent>
          </Tabs>

          <div className="sticky bottom-0 mt-4 border-t bg-background/95 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80">
            <div className="flex items-center justify-between gap-3">
              <p className="hidden text-xs text-muted-foreground sm:block">
                Campos com{' '}
                <span aria-hidden className="text-destructive">
                  *
                </span>{' '}
                são obrigatórios
              </p>
              <div className="flex w-full gap-2 sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 sm:flex-none"
                  disabled={saving}
                  onClick={() => navigate('/contatos')}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-emerald-600 text-white hover:bg-emerald-700 sm:flex-none"
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save aria-hidden className="h-4 w-4" />
                  )}
                  Salvar cliente
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
