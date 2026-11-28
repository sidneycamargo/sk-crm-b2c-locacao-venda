import { knex } from './knex.js'
import { migrationSource } from './migrations.js'
import { seed } from './seed.js'

export async function migrateLatest(): Promise<void> {
  const [batch, log] = await knex.migrate.latest({ migrationSource })
  console.log(
    log.length
      ? `Migrações aplicadas (lote ${batch}): ${log.join(', ')}`
      : 'Banco já está atualizado.',
  )
}

const cmd = process.argv[2]
if (process.argv[1]?.endsWith('cli.ts') || process.argv[1]?.endsWith('cli.js')) {
  try {
    if (cmd === 'migrate') await migrateLatest()
    else if (cmd === 'rollback') {
      const [, log] = await knex.migrate.rollback({ migrationSource })
      console.log(`Revertidas: ${log.join(', ') || 'nenhuma'}`)
    } else if (cmd === 'seed') {
      await migrateLatest()
      await seed()
    } else {
      console.error('Uso: cli.ts <migrate|rollback|seed>')
      process.exitCode = 1
    }
  } finally {
    await knex.destroy()
  }
}
