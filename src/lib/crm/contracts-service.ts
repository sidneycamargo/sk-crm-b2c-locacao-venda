import pb from '@/lib/pocketbase/client'

/**
 * Acesso aos contratos de locação (coleção `contracts` no PocketBase). O
 * isolamento por tenant está nas regras da coleção; este módulo só lê e
 * escreve pelo cliente pb. Exclusão é lógica e exige senha do usuário logado
 * (rota /backend/v1/contracts/delete, igual ao padrão de contatos).
 */

export interface Contract {
  id: string
  tenant: string
  numero?: number
  ano?: number
  situacao?: string
  cliente?: string
  telefone?: string
  data?: string
  data_instalacao?: string
  data_devolucao?: string
  diarias?: number
  valor_diaria?: number
  total?: number
  recibo?: number
  numero_recibo?: string
  observacao?: string
  deleted?: boolean
  created: string
  updated: string
  expand?: {
    cliente?: { id: string; name?: string; phone?: string }
  }
}

export interface NewContract {
  tenant: string
  numero?: number
  ano?: number
  situacao?: string
  cliente?: string
  telefone?: string
  data?: string
  data_instalacao?: string
  data_devolucao?: string
  diarias?: number
  valor_diaria?: number
  total?: number
  recibo?: number
  numero_recibo?: string
  observacao?: string
}

const COLLECTION = 'contracts'

/** Campos pesquisados pela busca rápida (qualquer campo principal). */
export const CONTRACT_SEARCH_FIELDS = [
  'numero',
  'ano',
  'situacao',
  'telefone',
  'numero_recibo',
  'observacao',
] as const

export function escapeFilter(v: string) {
  return v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

export async function listContracts(
  page: number,
  pageSize: number,
  search: string,
): Promise<{ items: Contract[]; totalItems: number }> {
  const filters: string[] = []
  const term = search.trim()
  if (term) {
    const escaped = escapeFilter(term)
    const digits = term.replace(/\D/g, '')
    const parts = CONTRACT_SEARCH_FIELDS.map((f) => `${f} ~ "${escaped}"`)
    // Número do contrato no formato 242/2026 e telefone só com dígitos.
    const [, numPart] = term.split('/')
    const num = Number.parseInt(numPart ?? term, 10)
    if (!Number.isNaN(num)) parts.push(`numero = ${num}`)
    if (digits.length >= 3) parts.push(`telefone ~ "${digits}"`)
    filters.push(`(${parts.join(' || ')})`)
  }
  const res = await pb.collection(COLLECTION).getList<Contract>(page, pageSize, {
    filter: filters.join(' && ') || undefined,
    sort: '-created',
    expand: 'cliente',
  })
  return { items: res.items, totalItems: res.totalItems }
}

export async function createContract(data: NewContract): Promise<Contract> {
  return pb.collection(COLLECTION).create<Contract>(data)
}

export async function updateContract(id: string, data: Partial<NewContract>): Promise<Contract> {
  return pb.collection(COLLECTION).update<Contract>(id, data)
}

/** Busca o próximo número livre para o tenant (último contrato + 1). */
export async function nextContractNumber(): Promise<number> {
  try {
    const last = await pb.collection(COLLECTION).getList<Contract>(1, 1, {
      sort: '-numero',
    })
    const current = last.items[0]?.numero ?? 0
    return (current || 0) + 1
  } catch (_) {
    return 1
  }
}

/** Exclusão com senha via hook server-side (valida senha + soft delete). */
export async function deleteContractWithPassword(
  contractId: string,
  password: string,
): Promise<{ ok: boolean; softDeleted: string }> {
  const token = pb.authStore.token
  const res = await fetch(`${pb.baseURL}/backend/v1/contracts/delete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token,
    },
    body: JSON.stringify({ contractId, password }),
  })
  if (!res.ok) {
    let message = 'Não foi possível excluir o contrato.'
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

/** Diárias a partir das datas (instalação → devolução), em dias corridos. */
export function diariasFromDates(
  dataInstalacao?: string,
  dataDevolucao?: string,
): number | undefined {
  if (!dataInstalacao || !dataDevolucao) return undefined
  const a = new Date(dataInstalacao).getTime()
  const b = new Date(dataDevolucao).getTime()
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return undefined
  const days = Math.round((b - a) / 86400000)
  return days >= 0 ? days : undefined
}

/** Total a partir de diárias × valor diária (arredondado em centavos). */
export function totalFromDiarias(diarias?: number, valorDiaria?: number): number | undefined {
  if (!diarias || !valorDiaria) return undefined
  return Math.round(diarias * valorDiaria * 100) / 100
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR')

/** Data no padrão do print: 29/11/2026. */
export function formatContractDate(value?: string): string {
  if (!value) return ''
  const date = new Date(value.replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? '' : dateFormatter.format(date)
}

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Valor monetário no padrão do print: 571,00. */
export function formatMoney(value?: number): string {
  if (value === undefined || value === null || Number.isNaN(value)) return ''
  return currencyFormatter.format(value)
}

/** Cliente exibido na linha (nome do contato vinculado ou texto livre). */
export function clienteLabel(contract: Contract): string {
  return contract.expand?.cliente?.name || ''
}
