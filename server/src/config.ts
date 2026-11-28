import 'dotenv/config'
import { randomBytes } from 'node:crypto'

function required(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`Variável de ambiente obrigatória ausente: ${name}`)
  return v
}

const clientRaw = (process.env.DB_CLIENT ?? 'pg').toLowerCase()
export const dbClient: 'pg' | 'mysql2' =
  clientRaw === 'mysql' || clientRaw === 'mysql2' || clientRaw === 'mariadb' ? 'mysql2' : 'pg'

const isProd = process.env.NODE_ENV === 'production'

function jwtSecretFromEnv(): string {
  if (isProd) {
    const secret = required('JWT_SECRET')
    if (secret.length < 32 || secret.startsWith('troque-')) {
      throw new Error('JWT_SECRET deve ser um segredo próprio, com ao menos 32 caracteres.')
    }
    return secret
  }
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET
  // Nunca um valor fixo: um deploy sem NODE_ENV aceitaria tokens forjados.
  console.warn('JWT_SECRET ausente: usando segredo aleatório (as sessões caem a cada reinício).')
  return randomBytes(48).toString('hex')
}

/** Vazio/false (padrão) ou os IPs/CIDRs dos proxies confiáveis, ex.: "loopback" ou "10.0.0.0/8". */
function trustProxyFromEnv(): boolean | string {
  const v = (process.env.TRUST_PROXY ?? '').trim()
  if (!v || v === 'false') return false
  return v === 'true' ? true : v
}

export const config = {
  isProd,
  port: Number(process.env.PORT ?? 3001),
  host: process.env.HOST ?? '0.0.0.0',
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:8080')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  appUrl: process.env.APP_URL ?? 'http://localhost:8080',
  jwtSecret: jwtSecretFromEnv(),
  trustProxy: trustProxyFromEnv(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  db: {
    url: process.env.DATABASE_URL,
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? (dbClient === 'pg' ? 5432 : 3306)),
    defaultPort: dbClient === 'pg' ? 5432 : 3306,
    user: process.env.DB_USER ?? 'crm',
    password: process.env.DB_PASSWORD ?? 'crm',
    name: process.env.DB_NAME ?? 'crm',
    ssl: process.env.DB_SSL === 'true',
    sslVerify: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
  },
  metaVerifyToken: process.env.META_VERIFY_TOKEN ?? '',
  whatsappVerifyToken: process.env.WHATSAPP_VERIFY_TOKEN ?? '',
  metaAppSecret: process.env.META_APP_SECRET ?? '',
  webhookTenantSlug: process.env.WEBHOOK_TENANT_SLUG ?? 'default-tenant',
  smtp: {
    host: process.env.SMTP_HOST ?? '',
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
    from: process.env.SMTP_FROM ?? 'CRM B2C <no-reply@localhost>',
  },
}
