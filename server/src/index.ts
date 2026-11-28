import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import Fastify from 'fastify'
import { ZodError } from 'zod'
import { config } from './config.js'
import { migrateLatest } from './db/cli.js'
import { knex } from './db/knex.js'
import { HttpError, zodToHttp } from './errors.js'
import { closeAll, pingAll } from './events.js'
import { appearanceRoutes } from './routes/appearance.js'
import { authRoutes } from './routes/auth.js'
import { crudRoutes } from './routes/crud.js'
import { eventsRoutes } from './routes/events.js'
import { webhookRoutes } from './routes/webhooks.js'

const app = Fastify({
  logger: { level: config.isProd ? 'info' : 'debug' },
  // só confie em X-Forwarded-For atrás de proxy (TRUST_PROXY), senão o rate limit é burlável
  trustProxy: config.trustProxy,
  bodyLimit: 1024 * 1024,
})

// Aceita corpo vazio com Content-Type JSON (ex.: DELETE vindo de clientes que sempre enviam o header).
app.addContentTypeParser('application/json', { parseAs: 'string' }, (_req, body, done) => {
  if (!body) return done(null, undefined)
  try {
    done(null, JSON.parse(body as string))
  } catch {
    done(new HttpError(400, 'JSON inválido.'))
  }
})

await app.register(helmet)
await app.register(cors, {
  origin: config.corsOrigins,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
})
await app.register(rateLimit, { max: 300, timeWindow: '1 minute' })

// streams SSE nunca terminam sozinhos: sem isto o close() ficaria pendurado
app.addHook('preClose', async () => closeAll())

app.setErrorHandler((err: any, req, reply) => {
  const http = err instanceof ZodError ? zodToHttp(err) : err
  if (http instanceof HttpError) {
    return reply
      .code(http.status)
      .send({ status: http.status, message: http.message, data: http.data })
  }
  if (err.statusCode && err.statusCode < 500) {
    return reply
      .code(err.statusCode)
      .send({ status: err.statusCode, message: err.message, data: {} })
  }
  req.log.error(err)
  return reply.code(500).send({ status: 500, message: 'Erro interno do servidor.', data: {} })
})

app.get('/health', async () => {
  await knex.raw('select 1')
  return { ok: true }
})

await app.register(
  async (api) => {
    await api.register(authRoutes)
    await api.register(crudRoutes)
    await api.register(appearanceRoutes)
    await api.register(eventsRoutes)
  },
  { prefix: '/api' },
)
// mesmos caminhos do PocketBase: /backend/v1/webhook/{meta,whatsapp}
await app.register(webhookRoutes, { prefix: '/backend/v1' })

await migrateLatest()
if (config.isProd && !config.metaAppSecret) {
  app.log.warn('META_APP_SECRET não definido: os webhooks POST serão recusados.')
}

const ping = setInterval(pingAll, 25_000) // mantém conexões SSE vivas atrás de proxies
ping.unref()

const shutdown = async () => {
  clearInterval(ping)
  await app.close()
  await knex.destroy()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

await app.listen({ port: config.port, host: config.host })
