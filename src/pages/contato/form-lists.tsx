import { Mail, Phone } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { formatPhoneBR } from '@/lib/masks'
import {
  EMAIL_LABELS,
  PHONE_LABELS,
  type ContactFormValues,
  type EmailEntry,
  type PhoneEntry,
} from '@/lib/crm/contact-form-schema'
import { TextField, SelectField, EntryRow, FormSection } from './form-fields'

/**
 * Abas de listas dinâmicas do cadastro de contato: Telefones e E-mails.
 * O campo "principal" compartilha o MESMO estado (whatsapp/email do form) que
 * alimenta as colunas WhatsApp/E-mail da lista de clientes — sem duplicar dados.
 */

type ErrorMap = Record<string, string>

interface ListSectionProps {
  values: ContactFormValues
  errors: ErrorMap
  listErrors: ErrorMap
  set: <K extends keyof ContactFormValues>(key: K, v: ContactFormValues[K]) => void
}

export function PhonesFields({
  values,
  errors,
  phones,
  listErrors,
  set,
  setPhones,
}: ListSectionProps & {
  phones: PhoneEntry[]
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

export function EmailsFields({
  values,
  errors,
  emails,
  listErrors,
  set,
  setEmails,
}: ListSectionProps & {
  emails: EmailEntry[]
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
