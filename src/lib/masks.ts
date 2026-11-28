/** Máscaras de entrada usadas nos formulários (CPF/CNPJ, CEP, telefone BR). */

export const CPF_MASK = '000.000.000-00'
export const CNPJ_MASK = '00.000.000/0000-00'
export const CEP_MASK = '00000-000'

/**
 * Aplica uma máscara no padrão '#' (dígito). `allowed` sobrescreve a classe
 * de caracteres considerada "dado" (ex.: CPF/CNPJ alfanumérico).
 */
export function applyMask(value: string, mask: string, allowed: RegExp = /\d/g): string {
  const chars = value.match(allowed) ?? []
  let out = ''
  let i = 0
  for (const m of mask) {
    if (m === '#') {
      if (i >= chars.length) break
      out += chars[i]
      i += 1
    } else {
      out += m
      if (chars.length === i && value.endsWith(m)) break
    }
  }
  return out
}

/** (11) 99999-9999 — insere o DDD quando o usuário não digitou. */
export function formatPhoneBR(value: string): string {
  let digits = value.replace(/\D/g, '')
  if (digits.length === 0) return ''
  if (digits.length <= 2 && value.startsWith('(')) return `(${digits}`
  digits = digits.slice(0, 11)
  if (digits.length <= 2) return `(${digits}`
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}
