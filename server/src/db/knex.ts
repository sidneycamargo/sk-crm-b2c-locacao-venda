import knexLib, { type Knex } from 'knex'
import { config, dbClient } from '../config.js'

function connection(): Knex.Config['connection'] {
  const { db } = config
  const ssl = db.ssl ? { rejectUnauthorized: db.sslVerify } : undefined
  const url = db.url ? new URL(db.url) : null
  const base = url
    ? {
        host: url.hostname,
        port: Number(url.port) || db.defaultPort,
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database: decodeURIComponent(url.pathname.slice(1)),
      }
    : { host: db.host, port: db.port, user: db.user, password: db.password, database: db.name }
  // timezone 'Z': no MySQL as datas são sempre lidas/gravadas em UTC.
  if (dbClient === 'mysql2') return { ...base, timezone: 'Z', charset: 'utf8mb4', ssl }
  return { ...base, ssl }
}

export const knex: Knex = knexLib({
  client: dbClient,
  connection: connection(),
  pool: { min: 0, max: 10 },
})

export const isPg = dbClient === 'pg'
