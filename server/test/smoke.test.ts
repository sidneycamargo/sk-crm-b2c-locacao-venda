/**
 * Teste de integração ponta a ponta: sobe o servidor real contra o banco indicado
 * nas variáveis DB_*. Ele grava dados — use `npm test`, que cria bancos descartáveis.
 */
import assert from 'node:assert/strict'
import { spawn, type ChildProcess } from 'node:child_process'
import { createHmac } from 'node:crypto'
import { once } from 'node:events'
import { after, before, describe, it } from 'node:test'
import { knex } from '../src/db/knex.js'

if (process.env.CRM_TEST_DB !== 'disposable') {
  throw new Error('Este teste grava no banco. Rode com `npm test` (bancos descartáveis).')
}

const APP_SECRET = 'segredo-app-meta'
const ORIGIN = 'http://localhost:8080'

interface Server {
  url: string
  proc: ChildProcess
  logs: () => string
}

async function startServer(port: number, env: Record<string, string> = {}): Promise<Server> {
  const proc = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
    env: {
      ...process.env,
      PORT: String(port),
      HOST: '127.0.0.1',
      CORS_ORIGIN: ORIGIN,
      APP_URL: ORIGIN,
      SMTP_HOST: '',
      META_VERIFY_TOKEN: 'verifica-meta',
      WHATSAPP_VERIFY_TOKEN: 'verifica-wpp',
      META_APP_SECRET: APP_SECRET,
      WEBHOOK_TENANT_SLUG: 'default-tenant',
      ...env,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let out = ''
  proc.stdout!.on('data', (d) => (out += d))
  proc.stderr!.on('data', (d) => (out += d))
  const url = `http://127.0.0.1:${port}`
  for (let i = 0; i < 100; i++) {
    if (proc.exitCode !== null) break
    try {
      if ((await fetch(`${url}/health`)).ok) return { url, proc, logs: () => out }
    } catch {
      // ainda subindo
    }
    await new Promise((r) => setTimeout(r, 100))
  }
  proc.kill('SIGKILL')
  throw new Error(`Servidor não subiu:\n${out}`)
}

async function stopServer(s: Server): Promise<number | null> {
  if (s.proc.exitCode !== null) return s.proc.exitCode
  const exited = once(s.proc, 'exit')
  s.proc.kill('SIGTERM')
  const timer = setTimeout(() => s.proc.kill('SIGKILL'), 5000)
  const [code] = await exited
  clearTimeout(timer)
  return code
}

let server: Server
let ipSeq = 0

/** Cada chamada usa um IP diferente (TRUST_PROXY=loopback) para não esbarrar no rate limit. */
async function api(
  method: string,
  path: string,
  opts: {
    token?: string
    body?: unknown
    ip?: string
    headers?: Record<string, string>
    raw?: string
  } = {},
) {
  ipSeq++
  const headers: Record<string, string> = {
    'x-forwarded-for': opts.ip ?? `10.0.${Math.floor(ipSeq / 250)}.${ipSeq % 250}`,
    ...opts.headers,
  }
  if (opts.token) headers.authorization = `Bearer ${opts.token}`
  const payload = opts.raw ?? (opts.body === undefined ? undefined : JSON.stringify(opts.body))
  if (payload !== undefined) headers['content-type'] ??= 'application/json'
  const res = await fetch(`${server.url}${path}`, { method, headers, body: payload })
  const text = await res.text()
  let body: any = text
  try {
    body = JSON.parse(text)
  } catch {
    // resposta em texto
  }
  return { status: res.status, body, headers: res.headers }
}

const run = Date.now().toString(36)
const PASSWORD = 'senha-forte-123'

async function signUp(company: string, email: string) {
  const reg = await api('POST', '/api/auth/register', {
    body: { companyName: company, fullName: 'Pessoa Teste', email, password: PASSWORD },
  })
  assert.equal(reg.status, 200, JSON.stringify(reg.body))
  const login = await api('POST', '/api/auth/login', { body: { email, password: PASSWORD } })
  assert.equal(login.status, 200, JSON.stringify(login.body))
  return login.body as { token: string; user: any }
}

describe(`backend em ${process.env.DB_CLIENT}`, () => {
  let a: { token: string; user: any }
  let b: { token: string; user: any }
  const emailA = `a-${run}@teste.local`
  const emailB = `b-${run}@teste.local`

  before(async () => {
    server = await startServer(3911, { TRUST_PROXY: 'loopback' })
    a = await signUp(`Imobiliária Ácme ${run}`, emailA)
    b = await signUp(`Outra Empresa ${run}`, emailB)
  })

  after(async () => {
    await stopServer(server)
    await knex.destroy()
  })

  describe('autenticação', () => {
    it('cadastro cria Owner com acesso ao fluxo de caixa', async () => {
      const me = await api('GET', '/api/auth/me', { token: a.token })
      assert.equal(me.status, 200)
      assert.equal(me.body.email, emailA)
      assert.deepEqual(me.body.permissions, { canViewCashFlow: true, canManageCashFlow: true })
      assert.equal(me.body.password_hash, undefined)
    })

    it('recusa e-mail repetido, senha curta e senha errada', async () => {
      const dup = await api('POST', '/api/auth/register', {
        body: { companyName: 'X', fullName: 'Y', email: emailA.toUpperCase(), password: PASSWORD },
      })
      assert.equal(dup.status, 400)
      assert.ok(dup.body.data.email)
      const curta = await api('POST', '/api/auth/register', {
        body: { companyName: 'X', fullName: 'Y', email: `c-${run}@teste.local`, password: '123' },
      })
      assert.equal(curta.status, 400)
      assert.ok(curta.body.data.password)
      const errada = await api('POST', '/api/auth/login', {
        body: { email: emailA, password: 'x' },
      })
      assert.equal(errada.status, 401)
    })

    it('exige token válido', async () => {
      assert.equal((await api('GET', '/api/contacts')).status, 401)
      assert.equal((await api('GET', '/api/contacts', { token: 'lixo' })).status, 401)
    })

    it('aceita nome de empresa longo e repetido', async () => {
      const nome = 'Empresa '.repeat(31) // 248 caracteres
      await signUp(nome, `longo1-${run}@teste.local`)
      await signUp(nome, `longo2-${run}@teste.local`)
    })

    it('cadastro não pode tomar o slug reservado aos webhooks', async () => {
      await knex('tenants').where({ slug: 'default-tenant' }).delete()
      const intruso = await signUp('Default Tenant', `intruso-${run}@teste.local`)
      const tenants = await api('GET', '/api/tenants', { token: intruso.token })
      assert.notEqual(tenants.body.items[0].slug, 'default-tenant')
    })

    it('limita tentativas de login por IP', async () => {
      let last = 0
      for (let i = 0; i < 12; i++) {
        last = (
          await api('POST', '/api/auth/login', {
            ip: '203.0.113.9',
            body: { email: emailA, password: 'x' },
          })
        ).status
      }
      assert.equal(last, 429)
    })
  })

  describe('contatos', () => {
    let id: string

    it('cria, lê, lista e ordena', async () => {
      const c = await api('POST', '/api/contacts', {
        token: a.token,
        body: {
          name: 'João Ção 😀',
          email: 'joao@teste.local',
          phone: '5511999990000',
          type: 'Lead',
          source: 'Site',
          tenant: b.user.tenant,
        },
      })
      assert.equal(c.status, 200, JSON.stringify(c.body))
      assert.equal(c.body.tenant, a.user.tenant, 'o tenant vem do token, não do corpo')
      assert.equal(c.body.name, 'João Ção 😀')
      assert.match(c.body.created, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/)
      assert.ok(Math.abs(Date.parse(c.body.created) - Date.now()) < 60_000, 'datas em UTC')
      id = c.body.id
      const list = await api('GET', '/api/contacts?sort=-updated&perPage=1', { token: a.token })
      assert.equal(list.status, 200)
      assert.equal(list.body.totalItems, 1)
      assert.equal((await api('GET', `/api/contacts/${id}`, { token: a.token })).body.id, id)
    })

    it('PATCH parcial preserva os demais campos', async () => {
      const r = await api('PATCH', `/api/contacts/${id}`, {
        token: a.token,
        body: { name: 'Novo Nome' },
      })
      assert.equal(r.status, 200, JSON.stringify(r.body))
      assert.equal(r.body.name, 'Novo Nome')
      assert.equal(r.body.email, 'joao@teste.local')
      assert.equal(r.body.phone, '5511999990000')
      assert.equal(r.body.type, 'Lead')
      assert.equal(r.body.source, 'Site')
    })

    it('isola por tenant', async () => {
      assert.equal((await api('GET', '/api/contacts', { token: b.token })).body.totalItems, 0)
      assert.equal((await api('GET', `/api/contacts/${id}`, { token: b.token })).status, 404)
      const patch = await api('PATCH', `/api/contacts/${id}`, {
        token: b.token,
        body: { name: 'invasão' },
      })
      assert.equal(patch.status, 404)
      assert.equal((await api('DELETE', `/api/contacts/${id}`, { token: b.token })).status, 404)
      const msg = await api('POST', '/api/messages', {
        token: b.token,
        body: { contact: id, content: 'oi', platform: 'whatsapp', direction: 'outbound' },
      })
      assert.equal(msg.status, 404)
    })

    it('recusa ordenação fora da lista branca e dados inválidos', async () => {
      assert.equal(
        (await api('GET', '/api/contacts?sort=password_hash', { token: a.token })).status,
        400,
      )
      assert.equal(
        (await api('POST', '/api/contacts', { token: a.token, body: { name: '' } })).status,
        400,
      )
      assert.equal(
        (await api('POST', '/api/contacts', { token: a.token, raw: '{quebrado' })).status,
        400,
      )
    })

    it('mensagens e exclusão em cascata', async () => {
      const m = await api('POST', '/api/messages', {
        token: a.token,
        body: { contact: id, content: 'olá', platform: 'whatsapp', direction: 'outbound' },
      })
      assert.equal(m.status, 200, JSON.stringify(m.body))
      assert.equal(
        (await api('GET', '/api/messages?sort=created', { token: a.token })).body.totalItems,
        1,
      )
      const del = await api('DELETE', `/api/contacts/${id}`, {
        token: a.token,
        headers: { 'content-type': 'application/json' },
      })
      assert.equal(del.status, 204)
      assert.equal((await api('GET', '/api/messages', { token: a.token })).body.totalItems, 0)
    })
  })

  describe('fluxo de caixa', () => {
    let id: string
    const base = {
      type: 'entrada',
      description: 'Aluguel',
      category: 'aluguel_recebido',
      amount: 3200.55,
      status: 'pendente',
      due_date: '2026-03-10 12:00:00.000Z',
    }

    it('cria com o formato de data enviado pela tela', async () => {
      const r = await api('POST', '/api/cash-flow-entries', { token: a.token, body: base })
      assert.equal(r.status, 200, JSON.stringify(r.body))
      assert.equal(r.body.amount, 3200.55)
      assert.equal(r.body.due_date, '2026-03-10T12:00:00.000Z')
      id = r.body.id
    })

    it('PATCH parcial preserva o vencimento', async () => {
      const r = await api('PATCH', `/api/cash-flow-entries/${id}`, {
        token: a.token,
        body: { status: 'pago' },
      })
      assert.equal(r.status, 200, JSON.stringify(r.body))
      assert.equal(r.body.status, 'pago')
      assert.equal(r.body.due_date, '2026-03-10T12:00:00.000Z')
      assert.equal(r.body.amount, 3200.55)
    })

    it('aceita vencimento além de 2038 (contratos longos)', async () => {
      const r = await api('POST', '/api/cash-flow-entries', {
        token: a.token,
        body: { ...base, due_date: '2045-01-10' },
      })
      assert.equal(r.status, 200, JSON.stringify(r.body))
      assert.equal(r.body.due_date, '2045-01-10T00:00:00.000Z')
    })

    it('ordena por vencimento', async () => {
      const r = await api('GET', '/api/cash-flow-entries?sort=-due_date&perPage=500', {
        token: a.token,
      })
      assert.equal(r.status, 200)
      assert.equal(r.body.items[0].due_date.slice(0, 4), '2045')
    })

    it('Vendedor não vê nem altera', async () => {
      const email = `vend-${run}@teste.local`
      const v = await signUp(`Vendas ${run}`, email)
      const role = await knex('roles').where({ tenant_id: v.user.tenant, name: 'Vendedor' }).first()
      await knex('users').where({ id: v.user.id }).update({ role_id: role.id })
      assert.equal((await api('GET', '/api/cash-flow-entries', { token: v.token })).status, 403)
      assert.equal(
        (await api('POST', '/api/cash-flow-entries', { token: v.token, body: base })).status,
        403,
      )
      const roles = await api('GET', '/api/roles', { token: v.token })
      assert.equal(roles.body.totalItems, 4)
    })

    it('isola por tenant e exclui', async () => {
      assert.equal(
        (await api('GET', `/api/cash-flow-entries/${id}`, { token: b.token })).status,
        404,
      )
      assert.equal(
        (await api('DELETE', `/api/cash-flow-entries/${id}`, { token: a.token })).status,
        204,
      )
    })
  })

  describe('aparência', () => {
    it('404 antes de salvar; depois grava e atualiza', async () => {
      assert.equal((await api('GET', '/api/appearance', { token: a.token })).status, 404)
      const body = {
        theme: 'dark',
        accent: '#4A90D9',
        kanban_stages: [{ id: 'c1', color: '#3B82F6' }],
      }
      assert.equal((await api('PUT', '/api/appearance', { token: a.token, body })).status, 200)
      const r = await api('PUT', '/api/appearance', {
        token: a.token,
        body: { ...body, theme: 'light' },
      })
      assert.equal(r.body.theme, 'light')
      assert.deepEqual(
        (await api('GET', '/api/appearance', { token: a.token })).body.kanban_stages,
        body.kanban_stages,
      )
    })
  })

  describe('webhooks', () => {
    let owner: { token: string; user: any }
    const sign = (raw: string) =>
      'sha256=' + createHmac('sha256', APP_SECRET).update(raw).digest('hex')
    const payload = JSON.stringify({
      object: 'whatsapp_business_account',
      entry: [
        {
          changes: [
            { value: { messages: [{ from: '5511988887777', text: { body: 'Quero visitar' } }] } },
          ],
        },
      ],
    })

    before(async () => {
      await knex('tenants').where({ slug: 'default-tenant' }).delete()
      owner = await signUp(`Webhook ${run}`, `wh-${run}@teste.local`)
      await knex('tenants').where({ id: owner.user.tenant }).update({ slug: 'default-tenant' })
    })

    it('responde ao desafio de verificação', async () => {
      const q = 'hub.mode=subscribe&hub.challenge=abc123'
      const ok = await api('GET', `/backend/v1/webhook/meta?${q}&hub.verify_token=verifica-meta`)
      assert.equal(ok.status, 200)
      assert.equal(String(ok.body), 'abc123')
      assert.equal(
        (await api('GET', `/backend/v1/webhook/whatsapp?${q}&hub.verify_token=errado`)).status,
        403,
      )
    })

    it('rejeita assinatura ausente, inválida ou corpo não JSON', async () => {
      assert.equal(
        (await api('POST', '/backend/v1/webhook/whatsapp', { raw: payload })).status,
        401,
      )
      const bad = await api('POST', '/backend/v1/webhook/whatsapp', {
        raw: payload,
        headers: { 'x-hub-signature-256': sign('outro') },
      })
      assert.equal(bad.status, 401)
      const text = await api('POST', '/backend/v1/webhook/whatsapp', {
        raw: 'oi',
        headers: { 'content-type': 'text/plain' },
      })
      assert.equal(text.status, 401)
    })

    it('cria um único Lead e registra cada mensagem', async () => {
      for (let i = 0; i < 2; i++) {
        const r = await api('POST', '/backend/v1/webhook/whatsapp', {
          raw: payload,
          headers: { 'x-hub-signature-256': sign(payload) },
        })
        assert.equal(r.status, 200, JSON.stringify(r.body))
      }
      const contacts = await api('GET', '/api/contacts', { token: owner.token })
      assert.equal(contacts.body.totalItems, 1)
      assert.equal(contacts.body.items[0].source, 'WhatsApp')
      assert.equal((await api('GET', '/api/messages', { token: owner.token })).body.totalItems, 2)
    })
  })

  describe('eventos em tempo real', () => {
    it('entrega só os eventos do próprio tenant', async () => {
      const ctrl = new AbortController()
      const res = await fetch(`${server.url}/api/events`, {
        headers: { authorization: `Bearer ${a.token}`, origin: ORIGIN },
        signal: ctrl.signal,
      })
      assert.equal(res.status, 200)
      assert.equal(res.headers.get('access-control-allow-origin'), ORIGIN)
      const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
      const other = await api('POST', '/api/contacts', { token: b.token, body: { name: 'de B' } })
      const mine = await api('POST', '/api/contacts', { token: a.token, body: { name: 'de A' } })
      let buf = ''
      const timer = setTimeout(() => ctrl.abort(), 3000)
      while (!buf.includes(mine.body.id)) buf += (await reader.read()).value ?? ''
      clearTimeout(timer)
      assert.ok(!buf.includes(other.body.id))
      ctrl.abort()
    })

    it('não libera CORS para origem desconhecida', async () => {
      const ctrl = new AbortController()
      const res = await fetch(`${server.url}/api/events`, {
        headers: { authorization: `Bearer ${a.token}`, origin: 'http://malicioso.example' },
        signal: ctrl.signal,
      })
      assert.equal(res.headers.get('access-control-allow-origin'), null)
      ctrl.abort()
    })
  })

  describe('recuperação de senha', () => {
    const linkTokens = () =>
      [...server.logs().matchAll(/reset-password\?token=([0-9a-f]{64})/g)].map((m) => m[1])
    const waitTokens = async (n: number) => {
      for (let i = 0; i < 50 && linkTokens().length < n; i++)
        await new Promise((r) => setTimeout(r, 50))
      return linkTokens()
    }

    it('não revela cadastro; o reset invalida sessões e links anteriores', async () => {
      const unknown = await api('POST', '/api/auth/forgot-password', {
        body: { email: `nada-${run}@teste.local` },
      })
      assert.deepEqual(unknown.body, { ok: true })
      await api('POST', '/api/auth/forgot-password', { body: { email: emailB } })
      await api('POST', '/api/auth/forgot-password', { body: { email: emailB } })
      const [first, second] = await waitTokens(2)
      const body = { token: second, password: 'outra-senha-456' }
      assert.equal((await api('POST', '/api/auth/reset-password', { body })).status, 200)
      assert.equal(
        (await api('POST', '/api/auth/reset-password', { body })).status,
        400,
        'uso único',
      )
      const old = await api('POST', '/api/auth/reset-password', { body: { ...body, token: first } })
      assert.equal(old.status, 400, 'link anterior deve morrer junto')
      assert.equal(
        (await api('GET', '/api/auth/me', { token: b.token })).status,
        401,
        'sessão antiga revogada',
      )
      const login = await api('POST', '/api/auth/login', {
        body: { email: emailB, password: 'outra-senha-456' },
      })
      assert.equal(login.status, 200)
      assert.equal((await api('GET', '/api/auth/me', { token: login.body.token })).status, 200)
    })
  })

  describe('operação', () => {
    it('sem TRUST_PROXY, X-Forwarded-For falso não fura o rate limit', async () => {
      const main = server
      server = await startServer(3912)
      try {
        let last = 0
        for (let i = 0; i < 12; i++) {
          last = (await api('POST', '/api/auth/login', { body: { email: emailA, password: 'x' } }))
            .status
        }
        assert.equal(last, 429)
      } finally {
        await stopServer(server)
        server = main
      }
    })

    it('em produção sem META_APP_SECRET o webhook recusa', async () => {
      const main = server
      server = await startServer(3913, {
        NODE_ENV: 'production',
        JWT_SECRET: 'x'.repeat(48),
        META_APP_SECRET: '',
      })
      try {
        const r = await api('POST', '/backend/v1/webhook/meta', {
          body: { object: 'page', entry: [] },
        })
        assert.equal(r.status, 401)
      } finally {
        await stopServer(server)
        server = main
      }
    })

    it('encerra limpo mesmo com um stream SSE aberto', async () => {
      const s = await startServer(3914)
      const ctrl = new AbortController()
      await fetch(`${s.url}/api/events`, {
        headers: { authorization: `Bearer ${a.token}` },
        signal: ctrl.signal,
      })
      const code = await stopServer(s)
      ctrl.abort()
      assert.equal(code, 0)
    })
  })
})
