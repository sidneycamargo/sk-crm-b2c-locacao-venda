/**
 * Documento único do cadastro de cliente: aceita CPF (11 dígitos) ou CNPJ
 * (14 dígitos). A máscara se adapta ao que é digitado e a validação usa os
 * dígitos verificadores padrão de cada documento.
 */

const CPF_WEIGHTS_1 = [10, 9, 8, 7, 6, 5, 4, 3, 2]
const CPF_WEIGHTS_2 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]
const CNPJ_WEIGHTS_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
const CNPJ_WEIGHTS_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]

const toDigitArray = (value: string) => value.replace(/\D/g, '').split('').map(Number)

/** Dígito verificador: soma ponderada em módulo 11 (regra da Receita Federal). */
function checkDigit(digits: number[], weights: number[], isCnpj: boolean): number {
  const sum = weights.reduce((acc, w, i) => acc + digits[i] * w, 0)
  const rest = sum % 11
  if (isCnpj) return rest < 2 ? 0 : 11 - rest
  return rest === 10 ? 0 : rest
}

/** CPF com 11 dígitos e dígitos verificadores corretos; sequências repetidas são rejeitadas. */
export function isValidCpf(value: string): boolean {
  const d = toDigitArray(value)
  if (d.length !== 11 || d.every((x) => x === d[0])) return false
  const d1 = checkDigit(d.slice(0, 9), CPF_WEIGHTS_1, false)
  const d2 = checkDigit(d.slice(0, 10), CPF_WEIGHTS_2, false)
  return d[9] === d1 && d[10] === d2
}

/** CNPJ com 14 dígitos e dígitos verificadores pelos pesos 5..2 e 6..2; sequências repetidas são rejeitadas. */
export function isValidCnpj(value: string): boolean {
  const d = toDigitArray(value)
  if (d.length !== 14 || d.every((x) => x === d[0])) return false
  const d1 = checkDigit(d.slice(0, 12), CNPJ_WEIGHTS_1, true)
  const d2 = checkDigit(d.slice(0, 13), CNPJ_WEIGHTS_2, true)
  return d[12] === d1 && d[13] === d2
}

/** Junta os grupos de dígitos com os separadores, parando quando os dígitos acabam. */
function groupDigits(digits: string, sizes: number[], separators: string[]): string {
  let out = ''
  let pos = 0
  for (let i = 0; i < sizes.length && pos < digits.length; i++) {
    if (i > 0) out += separators[i - 1]
    out += digits.slice(pos, pos + sizes[i])
    pos += sizes[i]
  }
  return out
}

/**
 * Máscara dinâmica: até 11 dígitos formata como CPF (000.000.000-00);
 * a partir do 12º dígito passa a CNPJ (00.000.000/0000-00). Máximo de 14 dígitos.
 */
export function formatCpfCnpjInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 14)
  if (digits.length <= 11) return groupDigits(digits, [3, 3, 3, 2], ['.', '.', '-'])
  return groupDigits(digits, [2, 3, 3, 4, 2], ['.', '.', '/', '-'])
}

/** Mensagem de erro do documento, ou null quando é válido. Vazio é erro (campo obrigatório). */
export function validateCpfCnpj(value: string): string | null {
  const digits = value.replace(/\D/g, '')
  if (digits.length === 0) return 'Informe o CPF ou CNPJ.'
  if (digits.length === 11) return isValidCpf(digits) ? null : 'CPF inválido'
  if (digits.length === 14) return isValidCnpj(digits) ? null : 'CNPJ inválido'
  return 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos).'
}

/** true quando o texto tem a quantidade de dígitos de um CPF ou de um CNPJ. */
export function isCompleteDocument(value: string): boolean {
  const length = value.replace(/\D/g, '').length
  return length === 11 || length === 14
}
