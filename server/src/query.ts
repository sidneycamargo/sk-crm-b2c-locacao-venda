import { z } from 'zod'
import type { Knex } from 'knex'
import { badRequest } from './errors.js'

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(500).default(100),
  sort: z.string().max(100).optional(),
})

/** Campos do contrato (estilo PocketBase) → colunas físicas. */
const COLUMN_ALIASES: Record<string, string> = { created: 'created_at', updated: 'updated_at' }

/**
 * Aplica paginação e ordenação (lista branca de colunas — nada vindo do cliente
 * vira SQL sem validação) e devolve { rows, totalItems, page, perPage }.
 */
export async function paginate(
  qb: Knex.QueryBuilder,
  query: unknown,
  allowedSort: string[],
  defaultSort = '-created',
) {
  const parsed = listQuery.safeParse(query)
  if (!parsed.success) throw badRequest('Parâmetros de listagem inválidos.')
  const { page, perPage } = parsed.data
  const sort = parsed.data.sort || defaultSort

  const total = await qb.clone().clearSelect().clearOrder().count({ c: '*' }).first()
  const totalItems = Number((total as { c: string | number }).c)

  for (const part of sort.split(',')) {
    const desc = part.trim().startsWith('-')
    const field = part.trim().replace(/^[-+]/, '')
    const column = COLUMN_ALIASES[field] ?? field
    if (!allowedSort.includes(column)) throw badRequest(`Ordenação por "${field}" não é permitida.`)
    qb.orderBy(column, desc ? 'desc' : 'asc')
  }
  qb.orderBy('id', 'asc') // desempate estável
  const rows = await qb.limit(perPage).offset((page - 1) * perPage)
  return { rows, totalItems, page, perPage }
}
