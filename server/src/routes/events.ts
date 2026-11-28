import type { FastifyInstance } from 'fastify'
import { requireTenant } from '../auth.js'
import { config } from '../config.js'
import { addClient } from '../events.js'

/** Stream SSE de mudanças do tenant. O front consome via fetch (header Authorization). */
export async function eventsRoutes(app: FastifyInstance) {
  app.get('/events', async (req, reply) => {
    const { tenantId } = await requireTenant(req)
    const origin = req.headers.origin
    const allowedOrigin = origin && config.corsOrigins.includes(origin) ? origin : null
    reply.hijack()
    const res = reply.raw
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'close', // encerrar o stream encerra também o socket
      'X-Accel-Buffering': 'no',
      // reply.hijack() pula os hooks do Fastify: repete o CORS manualmente
      ...(allowedOrigin ? { 'Access-Control-Allow-Origin': allowedOrigin, Vary: 'Origin' } : {}),
    })
    res.write('retry: 3000\n\n')
    const remove = addClient(tenantId, res)
    res.on('close', remove)
  })
}
