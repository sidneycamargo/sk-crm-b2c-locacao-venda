import { createHmac, timingSafeEqual } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import { config } from '../config.js'
import { knex } from '../db/knex.js'
import { emit } from '../events.js'
import { newId } from '../ids.js'

type Platform = 'whatsapp' | 'facebook' | 'instagram'

function validSignature(raw: Buffer | undefined, header: string | undefined): boolean {
  // sem segredo configurado: aceita apenas fora de produção
  if (!config.metaAppSecret) return !config.isProd
  if (!header?.startsWith('sha256=')) return false
  const expected = createHmac('sha256', config.metaAppSecret)
    .update(raw ?? Buffer.alloc(0))
    .digest()
  const got = Buffer.from(header.slice(7), 'hex')
  return got.length === expected.length && timingSafeEqual(got, expected)
}

/** Registra mensagem inbound, criando o contato (Lead) se o telefone/id ainda não existir. */
async function ingest(
  from: string,
  text: string,
  platform: Platform,
  label: string,
  source: string,
) {
  const tenant = await knex('tenants').where({ slug: config.webhookTenantSlug }).first()
  if (!tenant) return
  let contact = await knex('contacts').where({ tenant_id: tenant.id, phone: from }).first()
  if (!contact) {
    const id = newId()
    await knex('contacts').insert({
      id,
      tenant_id: tenant.id,
      name: `${label} Lead (${from})`,
      phone: from,
      type: 'Lead',
      source,
      created_at: new Date(),
      updated_at: new Date(),
    })
    contact = { id }
    emit(tenant.id, 'contacts', 'create', id)
  }
  const id = newId()
  await knex('messages').insert({
    id,
    tenant_id: tenant.id,
    contact_id: contact.id,
    content: text,
    platform,
    direction: 'inbound',
    created_at: new Date(),
    updated_at: new Date(),
  })
  await knex('contacts').where({ id: contact.id }).update({ updated_at: new Date() })
  emit(tenant.id, 'messages', 'create', id)
}

export async function webhookRoutes(app: FastifyInstance) {
  // Escopo próprio: guarda o corpo cru para validar a assinatura HMAC do Meta.
  app.register(async (scope) => {
    scope.removeContentTypeParser('application/json')
    scope.addContentTypeParser('application/json', { parseAs: 'buffer' }, (req, body, done) => {
      ;(req as any).rawBody = body
      try {
        done(null, body.length ? JSON.parse(body.toString('utf8')) : {})
      } catch (e) {
        done(e as Error)
      }
    })

    const verify = (expected: string) => async (req: any, reply: any) => {
      const q = req.query as Record<string, string>
      if (expected && q['hub.mode'] === 'subscribe' && q['hub.verify_token'] === expected) {
        return reply.code(200).type('text/plain').send(q['hub.challenge'])
      }
      return reply.code(403).type('text/plain').send('Forbidden')
    }
    scope.get('/webhook/meta', verify(config.metaVerifyToken))
    scope.get('/webhook/whatsapp', verify(config.whatsappVerifyToken))

    scope.post('/webhook/meta', async (req, reply) => {
      if (!validSignature((req as any).rawBody, req.headers['x-hub-signature-256'] as string)) {
        return reply.code(401).send('Invalid signature')
      }
      const body = req.body as any
      if (body?.object === 'page' || body?.object === 'instagram') {
        const ig = body.object === 'instagram'
        for (const entry of body.entry ?? []) {
          for (const ev of entry.messaging ?? []) {
            const sender = ev.sender?.id
            const text = ev.message?.text
            if (sender && text) {
              await ingest(
                String(sender),
                String(text),
                ig ? 'instagram' : 'facebook',
                ig ? 'Instagram' : 'Facebook',
                ig ? 'Instagram' : 'Facebook',
              )
            }
          }
        }
      }
      return reply.code(200).type('text/plain').send('EVENT_RECEIVED')
    })

    scope.post('/webhook/whatsapp', async (req, reply) => {
      if (!validSignature((req as any).rawBody, req.headers['x-hub-signature-256'] as string)) {
        return reply.code(401).send('Invalid signature')
      }
      const body = req.body as any
      if (body?.object === 'whatsapp_business_account') {
        for (const entry of body.entry ?? []) {
          for (const change of entry.changes ?? []) {
            for (const msg of change.value?.messages ?? []) {
              if (msg.from && msg.text?.body) {
                await ingest(
                  String(msg.from),
                  String(msg.text.body),
                  'whatsapp',
                  'WhatsApp',
                  'WhatsApp',
                )
              }
            }
          }
        }
      }
      return reply.code(200).type('text/plain').send('EVENT_RECEIVED')
    })
  })
}
