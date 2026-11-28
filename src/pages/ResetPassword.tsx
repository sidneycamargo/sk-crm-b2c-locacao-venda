import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Building2, AlertCircle, KeyRound } from 'lucide-react'
import { PasswordInput } from '@/components/PasswordInput'
import pb from '@/lib/pocketbase/client'
import { apiRequest } from '@/lib/api/client'
import { getBackendProvider, getSupabaseClient } from '@/lib/data'
import { extractFieldErrors } from '@/lib/pocketbase/errors'

const MIN_PASSWORD_LENGTH = 8

/**
 * Extrai o token de redefinição do link recebido por e-mail.
 * Formato atual (actionUrl configurada): /reset-password?token=...
 * Formato antigo do PocketBase: /_/#/auth/confirm/{TOKEN}
 */
function extractResetToken(searchParams: URLSearchParams): string {
  const fromQuery = searchParams.get('token') ?? ''
  if (fromQuery) return fromQuery
  const marker = '/auth/confirm/'
  const idx = window.location.hash.indexOf(marker)
  if (idx !== -1) {
    return window.location.hash.slice(idx + marker.length).split(/[?&]/)[0]
  }
  return ''
}

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = extractResetToken(searchParams)

  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setFieldErrors({})

    // Validação local antes de chamar o backend.
    const localErrors: Record<string, string> = {}
    if (password.length < MIN_PASSWORD_LENGTH) {
      localErrors.password = `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`
    }
    if (passwordConfirm !== password) {
      localErrors.passwordConfirm = 'As senhas não coincidem.'
    }
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors)
      return
    }

    setLoading(true)
    try {
      if (getBackendProvider() === 'api') {
        await apiRequest('/api/auth/reset-password', {
          method: 'POST',
          body: { token, password },
          auth: false,
        })
      } else if (getBackendProvider() === 'supabase') {
        // No Supabase o link de recovery já autentica o usuário; troca a senha da sessão.
        const { error } = await getSupabaseClient().auth.updateUser({ password })
        if (error) throw error
      } else {
        await pb.collection('users').confirmPasswordReset(token, password, passwordConfirm)
      }
      navigate('/login?reset=1', { replace: true })
    } catch (err) {
      const extracted = extractFieldErrors(err)
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted)
      } else {
        setErrorMsg(
          'Não foi possível redefinir a senha. O link pode ser inválido, ter expirado ou já ter sido utilizado.',
        )
      }
    } finally {
      setLoading(false)
    }
  }

  // Link sem token (ou em formato desconhecido).
  if (!token) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-4 animate-fade-in bg-gradient-to-br from-[#1B0F44] via-[#2A1B6E] to-[#0B1B4D]">
        <div className="mb-8 flex flex-col items-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground mb-4 shadow-md">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-white">B2C CRM</h1>
        </div>
        <Card className="w-full max-w-sm shadow-xl">
          <CardHeader className="text-center pb-2">
            <CardTitle>Link inválido</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="p-3 bg-amber-50 text-amber-700 text-sm rounded-md border border-amber-200 flex gap-2 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Este link de redefinição não é válido. Ele pode ter expirado ou já ter sido
                utilizado. Solicite um novo link para criar uma nova senha.
              </span>
            </div>
            <Button asChild className="w-full">
              <Link to="/forgot-password">Solicitar novo link</Link>
            </Button>
            <div className="text-center">
              <Link
                to="/login"
                className="text-sm text-slate-500 hover:text-primary font-medium dark:text-slate-400"
              >
                Voltar ao login
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-4 animate-fade-in bg-gradient-to-br from-[#1B0F44] via-[#2A1B6E] to-[#0B1B4D]">
      <div className="mb-8 flex flex-col items-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground mb-4 shadow-md">
          <Building2 className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-white">B2C CRM</h1>
      </div>
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader className="text-center pb-2">
          <CardTitle className="flex items-center justify-center gap-2">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
            Redefinir Senha
          </CardTitle>
          <CardDescription>
            Crie uma nova senha com pelo menos {MIN_PASSWORD_LENGTH} caracteres.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-100 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900 flex gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="reset-password">Nova senha</Label>
              <PasswordInput
                id="reset-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                aria-invalid={fieldErrors.password ? true : undefined}
              />
              {fieldErrors.password && (
                <p className="text-xs text-red-500">{fieldErrors.password}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="reset-password-confirm">Confirmar nova senha</Label>
              <PasswordInput
                id="reset-password-confirm"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                required
                autoComplete="new-password"
                aria-invalid={fieldErrors.passwordConfirm ? true : undefined}
              />
              {fieldErrors.passwordConfirm && (
                <p className="text-xs text-red-500">{fieldErrors.passwordConfirm}</p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar nova senha'}
            </Button>
            <div className="text-center">
              <Link
                to="/forgot-password"
                className="text-sm text-slate-500 hover:text-primary font-medium dark:text-slate-400"
              >
                Link expirado? Solicitar um novo
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
