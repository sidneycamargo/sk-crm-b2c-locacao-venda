import { CalendarDays, Mail, Phone, ShoppingBag, UserRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { TextField, SelectField, EntryRow, FormSection, EmptyHint } from './form-fields'
import { formatPhoneBR } from '@/lib/masks'
import {
  ESTADO_CIVIL_OPTIONS,
  ORIGEM_LEAD_OPTIONS,
  ORIGEM_OPTIONS,
  ORGANIZACAO_OPTIONS,
  POSICAO_MKT_OPTIONS,
  SEXO_OPTIONS,
  TIPO_DOCUMENTO_OPTIONS,
  UFS,
  PHONE_LABELS,
  EMAIL_LABELS,
  type ContactFormValues,
  type EmailEntry,
  type PhoneEntry,
  type VendasEntry,
} from '@/lib/crm/contact-form-schema'

type ErrorMap = Record<string, string>

interface SectionProps {
  values: ContactFormValues
  errors: ErrorMap
  listErrors?: ErrorMap
  set: <K extends keyof ContactFormValues>(key: K, v: ContactFormValues[K]) => void
}

export function ClienteFields({ values, errors, set }: SectionProps) {
  return (
    <>
      <TextField
        label="Nome completo"
        name="name"
        required
        icon={UserRound}
        value={values.name}
        error={errors.name}
        autoComplete="off"
        placeholder="Ex.: Maria Souza"
        onChange={(v) => set('name', v)}
        className="sm:col-span-2"
      />
      {/* Contato principal na primeira aba: alimenta phone/email do payload */}
      <TextField
        label="WhatsApp principal"
        name="whatsappCliente"
        icon={Phone}
        value={values.whatsapp}
        error={errors.whatsapp}
        inputMode="tel"
        autoComplete="tel"
        placeholder="(00) 00000-0000"
        onChange={(v) => set('whatsapp', formatPhoneBR(v))}
      />
      <TextField
        label="E-mail principal"
        name="emailCliente"
        type="email"
        icon={Mail}
        value={values.email}
        error={errors.email}
        autoComplete="email"
        placeholder="nome@exemplo.com"
        onChange={(v) => set('email', v)}
      />
      <TextField
        label="CPF / CNPJ"
        name="cpfCnpj"
        value={values.cpfCnpj}
        error={errors.cpfCnpj}
        inputMode="numeric"
        placeholder="000.000.000-00"
        onChange={(v) => set('cpfCnpj', v)}
      />
      <SelectField
        label="Sexo"
        name="sexo"
        value={values.sexo}
        options={SEXO_OPTIONS}
        placeholder="Selecione"
        onChange={(v) => set('sexo', v)}
      />
      <TextField
        label="Data de nascimento"
        name="dataNascimento"
        type="date"
        icon={CalendarDays}
        value={values.dataNascimento}
        onChange={(v) => set('dataNascimento', v)}
      />
      <SelectField
        label="Estado civil"
        name="estadoCivil"
        value={values.estadoCivil}
        options={ESTADO_CIVIL_OPTIONS}
        placeholder="Selecione"
        onChange={(v) => set('estadoCivil', v)}
      />
      <TextField
        label="Nacionalidade"
        name="nacionalidade"
        value={values.nacionalidade}
        placeholder="Brasileira"
        onChange={(v) => set('nacionalidade', v)}
      />
      <TextField
        label="Profissão"
        name="profissao"
        value={values.profissao}
        placeholder="Ex.: Engenheira"
        onChange={(v) => set('profissao', v)}
      />
    </>
  )
}

export function DocumentoFields({ values, errors, set }: SectionProps) {
  return (
    <>
      <SelectField
        label="Tipo de documento"
        name="tipoDocumento"
        value={values.tipoDocumento}
        options={TIPO_DOCUMENTO_OPTIONS}
        onChange={(v) => set('tipoDocumento', v as ContactFormValues['tipoDocumento'])}
      />
      <TextField
        label="Número do documento"
        name="documento"
        value={values.documento}
        error={errors.documento}
        placeholder="Ex.: 00.000.000-0"
        onChange={(v) => set('documento', v)}
      />
      <SelectField
        label="Posição no marketing"
        name="posicaoMkt"
        value={values.posicaoMkt}
        options={POSICAO_MKT_OPTIONS}
        onChange={(v) => set('posicaoMkt', v)}
      />
      <SelectField
        label="Origem do lead"
        name="origemLead"
        value={values.origemLead}
        options={ORIGEM_LEAD_OPTIONS}
        onChange={(v) => set('origemLead', v)}
      />
      <SelectField
        label="Organização"
        name="organizacao"
        value={values.organizacao}
        options={ORGANIZACAO_OPTIONS}
        onChange={(v) => set('organizacao', v)}
        className="sm:col-span-2"
      />
    </>
  )
}

export type CepStatus = 'idle' | 'loading' | 'notFound'

interface EnderecoProps extends SectionProps {
  cepStatus?: CepStatus
  onCepChange?: (v: string) => void
  onCepBlur?: () => void
}

export function EnderecoFields({
  values,
  errors,
  set,
  cepStatus,
  onCepChange,
  onCepBlur,
}: EnderecoProps) {
  // Cada linha é um grid próprio: garante que CEP fique sozinho,
  // Endereço+Número, Complemento+Bairro e Cidade+Estado em pares.
  return (
    <div className="space-y-4">
      {/* CEP: campo curto, na própria linha, com busca ViaCEP */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <TextField
          label="CEP"
          name="cep"
          value={values.cep}
          error={errors.cep || (cepStatus === 'notFound' ? 'CEP não encontrado' : undefined)}
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          onChange={(v) => (onCepChange ? onCepChange(v) : set('cep', v))}
          onBlur={onCepBlur}
          className="sm:col-span-1"
        />
      </div>
      {/* Endereço (largo) + Número (estreito) na mesma linha */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <TextField
          label="Endereço (rua, avenida…)"
          name="endereco"
          value={values.endereco}
          error={errors.endereco}
          autoComplete="street-address"
          placeholder="Ex.: Rua das Flores"
          onChange={(v) => set('endereco', v)}
          className="sm:col-span-3"
        />
        <TextField
          label="Número"
          name="numero"
          value={values.numero}
          error={errors.numero}
          inputMode="numeric"
          placeholder="123"
          onChange={(v) => set('numero', v)}
          className="sm:col-span-1"
        />
      </div>
      {/* Complemento + Bairro na mesma linha */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <TextField
          label="Complemento"
          name="complemento"
          value={values.complemento}
          placeholder="Apto, bloco…"
          onChange={(v) => set('complemento', v)}
          className="sm:col-span-1"
        />
        <TextField
          label="Bairro"
          name="bairro"
          value={values.bairro}
          placeholder="Centro"
          onChange={(v) => set('bairro', v)}
          className="sm:col-span-3"
        />
      </div>
      {/* Cidade + Estado na mesma linha */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <TextField
          label="Cidade"
          name="cidade"
          value={values.cidade}
          autoComplete="address-level2"
          placeholder="São Paulo"
          onChange={(v) => set('cidade', v)}
          className="sm:col-span-3"
        />
        <SelectField
          label="Estado (UF)"
          name="estado"
          value={values.estado}
          options={UFS}
          placeholder="UF"
          onChange={(v) => set('estado', v)}
          className="sm:col-span-1"
        />
      </div>
    </div>
  )
}

function VendasRow({
  index,
  venda,
  error,
  onChange,
  onRemove,
}: {
  index: number
  venda: VendasEntry
  error?: string
  onChange: (v: VendasEntry) => void
  onRemove: () => void
}) {
  return (
    <EntryRow onRemove={onRemove} removeLabel={`Remover venda ${index + 1}`}>
      <SelectField
        label="Origem"
        name={`venda-origem-${index}`}
        value={venda.origem}
        options={ORIGEM_OPTIONS}
        placeholder="Origem"
        error={error && venda.origem === '' ? error : undefined}
        onChange={(v) => onChange({ ...venda, origem: v })}
        className="flex-1"
      />
      <TextField
        label="Valor (R$)"
        name={`venda-valor-${index}`}
        value={venda.valor}
        inputMode="decimal"
        placeholder="0,00"
        error={error && venda.origem !== '' ? error : undefined}
        onChange={(v) => onChange({ ...venda, valor: v })}
        className="flex-1"
      />
    </EntryRow>
  )
}

export function VendasFields({ values, listErrors, set }: SectionProps) {
  const vendas = values.vendas
  const update = (index: number, v: VendasEntry) =>
    set(
      'vendas',
      vendas.map((vv, idx) => (idx === index ? v : vv)),
    )

  return (
    <FormSection
      title="Vendas"
      description="Compras e contratos já fechados com este cliente"
      icon={ShoppingBag as LucideIcon}
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => set('vendas', [...vendas, { origem: '', valor: '' }])}
        >
          Adicionar venda
        </Button>
      }
    >
      {vendas.length === 0 ? (
        <EmptyHint icon={ShoppingBag}>
          Nenhuma venda registrada. Use “Adicionar venda” para começar.
        </EmptyHint>
      ) : (
        <div className="space-y-3">
          {vendas.map((venda, i) => (
            <VendasRow
              key={i}
              index={i}
              venda={venda}
              error={listErrors?.[`vendas.${i}`]}
              onChange={(v) => update(i, v)}
              onRemove={() =>
                set(
                  'vendas',
                  vendas.filter((_, idx) => idx !== i),
                )
              }
            />
          ))}
        </div>
      )}
    </FormSection>
  )
}

function PhonesFields({
  values,
  errors,
  phones,
  listErrors,
  set,
  setPhones,
}: SectionProps & {
  phones: PhoneEntry[]
  listErrors: ErrorMap
  setPhones: (next: PhoneEntry[]) => void
}) {
  return (
    <FormSection
      title="Telefones"
      description="Todos os números deste contato"
      icon={Phone}
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setPhones([
              ...phones,
              { value: '', label: 'Pessoal' as const satisfies PhoneEntry['label'] },
            ])
          }
        >
          Adicionar telefone
        </Button>
      }
    >
      <div className="space-y-3">
        <TextField
          label="WhatsApp (principal)"
          name="whatsapp"
          required
          icon={Phone}
          value={values.whatsapp}
          error={errors.whatsapp}
          inputMode="tel"
          autoComplete="tel"
          placeholder="(00) 00000-0000"
          onChange={(v) => set('whatsapp', formatPhoneBR(v))}
        />
        {phones.map((p, i) => (
          <EntryRow
            key={i}
            onRemove={() => setPhones(phones.filter((_, idx) => idx !== i))}
            removeLabel={`Remover telefone ${i + 1}`}
            canRemove={phones.length > 1}
          >
            <TextField
              label={`Telefone ${i + 1}`}
              name={`phone-${i}`}
              icon={Phone}
              value={p.value}
              inputMode="tel"
              autoComplete={i === 0 ? 'tel' : 'off'}
              placeholder="(00) 00000-0000"
              error={listErrors?.[`phone.${i}`]}
              onChange={(v) =>
                setPhones(phones.map((pp, idx) => (idx === i ? { ...pp, value: v } : pp)))
              }
              className="flex-1"
            />
            <SelectField
              label="Tipo"
              name={`phone-label-${i}`}
              value={p.label}
              options={PHONE_LABELS}
              onChange={(v) =>
                setPhones(
                  phones.map((pp, idx) =>
                    idx === i ? { ...pp, label: v as PhoneEntry['label'] } : pp,
                  ),
                )
              }
              className="w-full sm:w-40"
            />
          </EntryRow>
        ))}
      </div>
    </FormSection>
  )
}

function EmailsFields({
  values,
  errors,
  emails,
  listErrors,
  set,
  setEmails,
}: SectionProps & {
  emails: EmailEntry[]
  listErrors: ErrorMap
  setEmails: (next: EmailEntry[]) => void
}) {
  return (
    <FormSection
      title="E-mails"
      description="Endereços de e-mail do contato"
      icon={Mail}
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setEmails([
              ...emails,
              { value: '', label: 'Pessoal' as const satisfies EmailEntry['label'] },
            ])
          }
        >
          Adicionar e-mail
        </Button>
      }
    >
      <div className="space-y-3">
        <TextField
          label="E-mail (principal)"
          name="email"
          required
          icon={Mail}
          type="email"
          value={values.email}
          error={errors.email}
          autoComplete="email"
          placeholder="nome@exemplo.com"
          onChange={(v) => set('email', v)}
        />
        {emails.map((em, i) => (
          <EntryRow
            key={i}
            onRemove={() => setEmails(emails.filter((_, idx) => idx !== i))}
            removeLabel={`Remover e-mail ${i + 1}`}
            canRemove={emails.length > 1}
          >
            <TextField
              label={`E-mail ${i + 1}`}
              name={`email-${i}`}
              type="email"
              icon={Mail}
              value={em.value}
              autoComplete={i === 0 ? 'email' : 'off'}
              placeholder="nome@exemplo.com"
              error={listErrors?.[`email.${i}`]}
              onChange={(v) =>
                setEmails(emails.map((ee, idx) => (idx === i ? { ...ee, value: v } : ee)))
              }
              className="flex-1"
            />
            <SelectField
              label="Tipo"
              name={`email-label-${i}`}
              value={em.label}
              options={EMAIL_LABELS}
              onChange={(v) =>
                setEmails(
                  emails.map((ee, idx) =>
                    idx === i ? { ...ee, label: v as EmailEntry['label'] } : ee,
                  ),
                )
              }
              className="w-full sm:w-40"
            />
          </EntryRow>
        ))}
      </div>
    </FormSection>
  )
}

export { PhonesFields, EmailsFields }
