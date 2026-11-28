import bcrypt from 'bcryptjs'
import { knex } from './knex.js'
import { newId } from '../ids.js'
import { config } from '../config.js'

const now = () => new Date()

export interface RoleSeed {
  name: string
  view: boolean
  manage: boolean
  can_manage: boolean
}

/** Roles padrão de um tenant. Owner e Super Admin/Gestor têm acesso total ao fluxo de caixa. */
export const DEFAULT_ROLES: RoleSeed[] = [
  { name: 'Owner', view: true, manage: true, can_manage: true },
  { name: 'Gestor', view: true, manage: true, can_manage: true },
  { name: 'Vendedor', view: false, manage: false, can_manage: false },
  { name: 'Instalador', view: false, manage: false, can_manage: false },
]

type Trx = typeof knex

export async function createRoles(trx: Trx, tenantId: string): Promise<Record<string, string>> {
  const ids: Record<string, string> = {}
  for (const r of DEFAULT_ROLES) {
    const id = newId()
    ids[r.name] = id
    await trx('roles').insert({
      id,
      tenant_id: tenantId,
      name: r.name,
      permissions: JSON.stringify({ can_manage: r.can_manage }),
      can_view_cash_flow: r.view,
      can_manage_cash_flow: r.manage,
      created_at: now(),
      updated_at: now(),
    })
  }
  return ids
}

/** Slug livre para um novo cadastro. O slug dos webhooks é reservado ao seed. */
export async function uniqueSlug(trx: Trx, base: string): Promise<string> {
  const root = base.slice(0, 180).replace(/-$/, '') || 'tenant' // coluna: 191
  let slug = root
  let n = 1
  while (slug === config.webhookTenantSlug || (await trx('tenants').where({ slug }).first())) {
    slug = `${root}-${n++}`
  }
  return slug
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

/** Idempotente: cria o tenant padrão e (se SEED_ADMIN_PASSWORD definido) o admin. */
export async function seed(): Promise<void> {
  let tenant = await knex('tenants').where({ slug: config.webhookTenantSlug }).first()
  let roleIds: Record<string, string> = {}
  if (!tenant) {
    const id = newId()
    await knex('tenants').insert({
      id,
      name: 'Empresa Padrão',
      slug: config.webhookTenantSlug,
      active: true,
      created_at: now(),
      updated_at: now(),
    })
    tenant = { id }
    roleIds = await createRoles(knex, id)
    console.log(`Tenant "${config.webhookTenantSlug}" criado.`)
  } else {
    const roles = await knex('roles').where({ tenant_id: tenant.id })
    roleIds = Object.fromEntries(roles.map((r: { name: string; id: string }) => [r.name, r.id]))
  }

  const email = (process.env.SEED_ADMIN_EMAIL ?? '').toLowerCase().trim()
  const password = process.env.SEED_ADMIN_PASSWORD ?? ''
  if (email && password) {
    if (password.length < 8) throw new Error('SEED_ADMIN_PASSWORD deve ter ao menos 8 caracteres.')
    if (!(await knex('users').where({ email }).first())) {
      await knex('users').insert({
        id: newId(),
        email,
        password_hash: await bcrypt.hash(password, 12),
        name: 'Admin',
        tenant_id: tenant.id,
        role_id: roleIds['Owner'] ?? null,
        verified: true,
        created_at: now(),
        updated_at: now(),
      })
      console.log(`Usuário admin ${email} criado.`)
    }
  } else {
    console.log('Defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD para criar o usuário admin.')
  }

  if (process.env.SEED_DEMO_DATA === 'true') await seedDemo(tenant.id)
}

async function seedDemo(tenantId: string): Promise<void> {
  if (await knex('cash_flow_entries').where({ tenant_id: tenantId }).first()) return
  const d = new Date()
  const rows = [
    ['entrada', 'Aluguel recebido - Apto Pinheiros', 'aluguel_recebido', 3200, 'pago', 5],
    ['entrada', 'Comissão de venda - Casa Vila Madalena', 'venda_imovel', 18500, 'pago', 8],
    ['entrada', 'Sinal de locação - Sala Comercial', 'sinal_locacao', 5500, 'pendente', 20],
    ['saida', 'Manutenção preventiva - Galpão Industrial', 'manutencao', 1200, 'pago', 10],
    ['saida', 'Comissão de corretores', 'comissao', 4200, 'pago', 12],
    ['saida', 'Impostos e taxas', 'impostos', 2100, 'pendente', 25],
  ] as const
  for (const [type, description, category, amount, status, day] of rows) {
    await knex('cash_flow_entries').insert({
      id: newId(),
      tenant_id: tenantId,
      type,
      description,
      category,
      amount,
      status,
      due_date: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), day, 12)),
      created_at: now(),
      updated_at: now(),
    })
  }
  for (const [name, email, type, source] of [
    ['Marcos Silva', 'marcos.silva@email.com', 'Lead', 'Site'],
    ['Ana Souza', 'ana.souza@email.com', 'Cliente', 'Indicação'],
  ]) {
    await knex('contacts').insert({
      id: newId(),
      tenant_id: tenantId,
      name,
      email,
      type,
      source,
      created_at: now(),
      updated_at: now(),
    })
  }
  console.log('Dados de demonstração inseridos.')
}
