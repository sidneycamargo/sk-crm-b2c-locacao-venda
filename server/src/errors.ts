import { ZodError } from 'zod'

/** Erro HTTP no formato do PocketBase: { status, message, data: { campo: { code, message } } }. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public data: Record<string, { code: string; message: string }> = {},
  ) {
    super(message)
  }
}

export const badRequest = (message: string, data?: HttpError['data']) =>
  new HttpError(400, message, data)
export const unauthorized = (message = 'Não autenticado.') => new HttpError(401, message)
export const forbidden = (message = 'Sem permissão para esta ação.') => new HttpError(403, message)
export const notFound = (message = 'Registro não encontrado.') => new HttpError(404, message)

export function zodToHttp(err: ZodError): HttpError {
  const data: HttpError['data'] = {}
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? '_')
    if (!data[key]) data[key] = { code: `validation_${issue.code}`, message: issue.message }
  }
  return new HttpError(400, 'Dados inválidos', data)
}
