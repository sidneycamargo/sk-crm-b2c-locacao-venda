import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { authenticate } from '../auth.js'
import { knex } from '../db/knex.js'
import { notFound, zodToHttp } from '../errors.js'
import { newId } from '../ids.js'
import { toAppearance } from '../serialize.js'

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida.')
const body = z.object({
  theme: z.enum(['light', 'dark']),
  accent: hex,
  kanban_stages: z.array(z.object({ id: z.string().max(50), color: hex })).max(50),
})

/** Preferências de aparência: um registro por usuário. */
export async function appearanceRoutes(app: FastifyInstance) {
  app.get('/appearance', async (req) => {
    const user = await authenticate(req)
    const row = await knex('appearance_settings').where({ user_id: user.id }).first()
    if (!row) throw notFound('Sem preferências salvas.')
    return toAppearance(row)
  })

  app.put('/appearance', async (req) => {
    const user = await authenticate(req)
    const r = body.safeParse(req.body)
    if (!r.success) throw zodToHttp(r.error)
    const values = {
      theme: r.data.theme,
      accent: r.data.accent.toLowerCase(),
      kanban_stages: JSON.stringify(r.data.kanban_stages),
      updated_at: new Date(),
    }
    const updated = await knex('appearance_settings').where({ user_id: user.id }).update(values)
    if (!updated) {
      await knex('appearance_settings').insert({
        id: newId(),
        user_id: user.id,
        created_at: new Date(),
        ...values,
      })
    }
    return toAppearance(await knex('appearance_settings').where({ user_id: user.id }).first())
  })
}
