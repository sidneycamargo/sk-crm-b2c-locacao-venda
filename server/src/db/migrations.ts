import type { Knex } from 'knex'
import { isPg } from './knex.js'

/**
 * Migrações em código (mesmo schema para MySQL e PostgreSQL).
 * Ids são `string(15)` (formato PocketBase) gerados pela aplicação.
 * Datas são `timestamptz` no PostgreSQL e `datetime` (sempre UTC) no MySQL.
 */

interface Migration {
  name: string
  up(knex: Knex): Promise<void>
  down(knex: Knex): Promise<void>
}

const ts = (t: Knex.CreateTableBuilder, name: string) =>
  t.datetime(name, { useTz: isPg, precision: 3 }).notNullable()

const migrations: Migration[] = [
  {
    name: '001_init',
    async up(knex) {
      await knex.schema.createTable('tenants', (t) => {
        t.string('id', 15).primary()
        t.string('name', 255).notNullable()
        t.string('slug', 191).notNullable().unique()
        t.boolean('active').notNullable().defaultTo(true)
        ts(t, 'created_at')
        ts(t, 'updated_at')
      })

      await knex.schema.createTable('roles', (t) => {
        t.string('id', 15).primary()
        t.string('tenant_id', 15)
          .notNullable()
          .references('id')
          .inTable('tenants')
          .onDelete('CASCADE')
        t.string('name', 100).notNullable()
        t.json('permissions')
        t.boolean('can_view_cash_flow').notNullable().defaultTo(false)
        t.boolean('can_manage_cash_flow').notNullable().defaultTo(false)
        ts(t, 'created_at')
        ts(t, 'updated_at')
        t.index(['tenant_id'])
      })

      await knex.schema.createTable('users', (t) => {
        t.string('id', 15).primary()
        t.string('email', 191).notNullable().unique() // normalizado em minúsculas pela aplicação
        t.string('password_hash', 255).notNullable()
        t.string('name', 255).notNullable().defaultTo('')
        t.string('avatar', 500)
        t.string('tenant_id', 15).references('id').inTable('tenants').onDelete('CASCADE')
        t.string('role_id', 15).references('id').inTable('roles').onDelete('SET NULL')
        t.boolean('verified').notNullable().defaultTo(false)
        t.integer('token_version').notNullable().defaultTo(0) // incrementar revoga os JWTs
        ts(t, 'created_at')
        ts(t, 'updated_at')
        t.index(['tenant_id'])
      })

      await knex.schema.createTable('password_resets', (t) => {
        t.string('id', 15).primary()
        t.string('user_id', 15).notNullable().references('id').inTable('users').onDelete('CASCADE')
        t.string('token_hash', 64).notNullable().unique()
        ts(t, 'expires_at')
        t.boolean('used').notNullable().defaultTo(false)
        ts(t, 'created_at')
      })

      await knex.schema.createTable('contacts', (t) => {
        t.string('id', 15).primary()
        t.string('tenant_id', 15)
          .notNullable()
          .references('id')
          .inTable('tenants')
          .onDelete('CASCADE')
        t.string('name', 255).notNullable()
        t.string('email', 255)
        t.string('phone', 50)
        t.string('type', 50)
        t.string('source', 100)
        ts(t, 'created_at')
        ts(t, 'updated_at')
        t.index(['tenant_id', 'created_at'])
        t.index(['tenant_id', 'updated_at'])
        t.index(['tenant_id', 'phone'])
      })

      await knex.schema.createTable('messages', (t) => {
        t.string('id', 15).primary()
        t.string('tenant_id', 15)
          .notNullable()
          .references('id')
          .inTable('tenants')
          .onDelete('CASCADE')
        t.string('contact_id', 15).references('id').inTable('contacts').onDelete('CASCADE')
        t.text('content').notNullable()
        t.enu('platform', ['whatsapp', 'facebook', 'instagram']).notNullable()
        t.enu('direction', ['inbound', 'outbound']).notNullable()
        ts(t, 'created_at')
        ts(t, 'updated_at')
        t.index(['tenant_id', 'created_at'])
        t.index(['contact_id'])
      })

      await knex.schema.createTable('cash_flow_entries', (t) => {
        t.string('id', 15).primary()
        t.string('tenant_id', 15)
          .notNullable()
          .references('id')
          .inTable('tenants')
          .onDelete('CASCADE')
        t.enu('type', ['entrada', 'saida']).notNullable()
        t.string('description', 255).notNullable()
        t.enu('category', [
          'aluguel_recebido',
          'venda_imovel',
          'sinal_locacao',
          'manutencao',
          'comissao',
          'impostos',
          'despesas_administrativas',
          'outras',
        ]).notNullable()
        t.decimal('amount', 14, 2).notNullable().defaultTo(0)
        t.enu('status', ['pago', 'pendente']).notNullable()
        t.datetime('due_date', { useTz: isPg, precision: 3 })
        ts(t, 'created_at')
        ts(t, 'updated_at')
        t.index(['tenant_id', 'due_date'])
      })

      await knex.schema.createTable('appearance_settings', (t) => {
        t.string('id', 15).primary()
        t.string('user_id', 15)
          .notNullable()
          .unique()
          .references('id')
          .inTable('users')
          .onDelete('CASCADE')
        t.enu('theme', ['light', 'dark']).notNullable().defaultTo('dark')
        t.string('accent', 20).notNullable()
        t.json('kanban_stages')
        ts(t, 'created_at')
        ts(t, 'updated_at')
      })
    },
    async down(knex) {
      for (const table of [
        'appearance_settings',
        'cash_flow_entries',
        'messages',
        'contacts',
        'password_resets',
        'users',
        'roles',
        'tenants',
      ]) {
        await knex.schema.dropTableIfExists(table)
      }
    },
  },
]

export const migrationSource: Knex.MigrationSource<Migration> = {
  async getMigrations() {
    return migrations
  },
  getMigrationName: (m) => m.name,
  async getMigration(m) {
    return m
  },
}
