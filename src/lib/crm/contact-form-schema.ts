import { z } from 'zod'

/**
 * Validação do formulário de novo contato (/contatos/novo).
 * Todos os campos existentes da tela antiga foram mantidos — a validação
 * apenas formaliza regras já esperadas (nome, e-mail, telefone, endereço).
 */

export const ORIGEM_OPTIONS = ['Locação', 'Venda', 'Indicação', 'Portal', 'Outro'] as const
export const TIPO_DOCUMENTO_OPTIONS = ['RG', 'CNH', 'Passaporte'] as const
export const SEXO_OPTIONS = ['Feminino', 'Masculino', 'Prefiro não informar'] as const
export const ESTADO_CIVIL_OPTIONS = [
  'Solteiro(a)',
  'Casado(a)',
  'Divorciado(a)',
  'Viúvo(a)',
  'União estável',
] as const
export const POSICAO_MKT_OPTIONS = [
  'Cliente',
  'Lead',
  'Prospect',
  'Parceiro',
  'Fornecedor',
] as const
export const ORIGEM_LEAD_OPTIONS = [
  'Site',
  'WhatsApp',
  'Telefone',
  'Indicação',
  'Redes sociais',
  'Outro',
] as const
export const ORGANIZACAO_OPTIONS = ['Pessoa Física', 'Pessoa Jurídica'] as const
export const UFS = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
] as const

export const PHONE_LABELS = ['Pessoal', 'Comercial', 'Recado', 'Outro'] as const
export const EMAIL_LABELS = ['Pessoal', 'Comercial', 'Outro'] as const

export interface PhoneEntry {
  value: string
  label: (typeof PHONE_LABELS)[number]
}
export interface EmailEntry {
  value: string
  label: (typeof EMAIL_LABELS)[number]
}
export interface VendasEntry {
  origem: string
  valor: string
}

export interface ContactFormValues {
  // Cliente
  name: string
  cpfCnpj: string
  sexo: string
  dataNascimento: string
  estadoCivil: string
  nacionalidade: string
  profissao: string
  tipoDocumento: string
  documento: string
  whatsapp: string
  email: string
  posicaoMkt: string
  origemLead: string
  organizacao: string
  // Endereço
  cep: string
  endereco: string
  numero: string
  complemento: string
  bairro: string
  cidade: string
  estado: string
  // Vendas
  vendas: VendasEntry[]
}

export const EMPTY_CONTACT_FORM: ContactFormValues = {
  name: '',
  cpfCnpj: '',
  sexo: '',
  dataNascimento: '',
  estadoCivil: '',
  nacionalidade: '',
  profissao: '',
  tipoDocumento: 'RG',
  documento: '',
  whatsapp: '',
  email: '',
  posicaoMkt: 'Cliente',
  origemLead: 'Site',
  organizacao: 'Pessoa Física',
  cep: '',
  endereco: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  estado: '',
  vendas: [],
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const emailList = z
  .array(
    z.object({
      value: z
        .string()
        .trim()
        .refine((v) => v === '' || EMAIL_RE.test(v), { message: 'E-mail inválido.' }),
      label: z.string(),
    }),
  )
  .refine((list) => list.some((e) => e.value.trim() !== ''), {
    message: 'Adicione ao menos um e-mail.',
  })
  .refine(
    (list) =>
      new Set(list.map((e) => e.value.trim().toLowerCase())).size ===
      list.filter((e) => e.value.trim()).length,
    {
      message: 'Há e-mails repetidos na lista.',
    },
  )

const phoneList = z
  .array(
    z.object({
      value: z
        .string()
        .refine((v) => v.replace(/\D/g, '').length >= 10, {
          message: 'Informe DDD + número (10 ou 11 dígitos).',
        }),
      label: z.string(),
    }),
  )
  .refine(
    (list) =>
      new Set(list.map((p) => p.value.replace(/\D/g, ''))).size ===
      list.filter((p) => p.value.replace(/\D/g, '')).length,
    {
      message: 'Há telefones repetidos na lista.',
    },
  )

const vendasList = z
  .array(
    z.object({
      origem: z.string().min(1, 'Informe a origem da venda.'),
      valor: z
        .string()
        .refine((v) => v.trim() !== '' && !Number.isNaN(Number(v.replace(',', '.'))), {
          message: 'Informe um valor numérico válido.',
        }),
    }),
  )
  .optional()
  .default([])

/** Valida uma entrada individual de telefone; devolve mensagem de erro ou null. */
export function validatePhoneEntry(entry: PhoneEntry): string | null {
  const digits = entry.value.replace(/\D/g, '')
  if (digits.length === 0) return 'Informe o número do telefone.'
  if (digits.length < 10) return 'Informe DDD + número (10 ou 11 dígitos).'
  return null
}

/** Valida uma entrada individual de e-mail; devolve mensagem de erro ou null. */
export function validateEmailEntry(entry: EmailEntry): string | null {
  const v = entry.value.trim()
  if (v === '') return 'Informe o endereço de e-mail.'
  if (!EMAIL_RE.test(v)) return 'E-mail inválido.'
  return null
}

/** Valida uma entrada de venda; devolve mensagem de erro ou null. */
export function validateVendaEntry(entry: VendasEntry): string | null {
  if (entry.origem === '') return 'Informe a origem da venda.'
  const valor = entry.valor.trim()
  if (valor === '' || Number.isNaN(Number(valor.replace(',', '.')))) {
    return 'Informe um valor numérico válido.'
  }
  return null
}

export const contactFormSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do contato.').max(255, 'Nome muito longo.'),
  cpfCnpj: z
    .string()
    .refine(
      (v) => v === '' || v.replace(/\D/g, '').length === 11 || v.replace(/\D/g, '').length === 14,
      {
        message: 'CPF deve ter 11 dígitos; CNPJ, 14.',
      },
    ),
  sexo: z.string(),
  dataNascimento: z.string(),
  estadoCivil: z.string(),
  nacionalidade: z.string(),
  profissao: z.string(),
  tipoDocumento: z.enum(TIPO_DOCUMENTO_OPTIONS),
  documento: z.string().max(40, 'Documento muito longo.'),
  whatsapp: z
    .string()
    .refine((v) => v === '' || v.replace(/\D/g, '').length >= 10, {
      message: 'Informe DDD + número.',
    }),
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || EMAIL_RE.test(v), { message: 'E-mail inválido.' }),
  posicaoMkt: z.string().min(1, 'Informe a posição no marketing.'),
  origemLead: z.string().min(1, 'Informe a origem do lead.'),
  organizacao: z.string().min(1, 'Informe a organização.'),
  cep: z
    .string()
    .refine((v) => v === '' || v.replace(/\D/g, '').length === 8, {
      message: 'CEP deve ter 8 dígitos.',
    }),
  endereco: z.string().max(255, 'Endereço muito longo.'),
  numero: z.string().max(20, 'Número muito longo.'),
  complemento: z.string().max(120, 'Complemento muito longo.'),
  bairro: z.string().max(120, 'Bairro muito longo.'),
  cidade: z.string().max(120, 'Cidade muito longo.'),
  estado: z.string(),
  vendas: vendasList,
  phones: phoneList,
  emails: emailList,
})

export type ContactFormSchema = z.infer<typeof contactFormSchema>
