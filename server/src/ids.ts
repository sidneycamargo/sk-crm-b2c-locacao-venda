import { randomBytes } from 'node:crypto'

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789'

/** Id alfanumérico de 15 caracteres (mesmo formato do PocketBase). */
export function newId(): string {
  const bytes = randomBytes(15)
  let out = ''
  for (let i = 0; i < 15; i++) out += ALPHABET[bytes[i] % ALPHABET.length]
  return out
}
