import { useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { useNavigate, Navigate, Link, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Building2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { PasswordInput } from '@/components/PasswordInput'
import { getBackendProvider } from '@/lib/data'
import { startOAuth2, useOAuth2Redirect, hasOAuth2Callback } from '@/hooks/use-oauth2-redirect'

const OAUTH_REDIRECT_URL = window.location.origin + '/login'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [socialLoading, setSocialLoading] = useState<'google' | 'facebook' | null>(null)
  const { signIn, user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Completa o fluxo OAuth2 (sem popup) quando o provedor volta com ?code=...&state=...
  useOAuth2Redirect('google', OAUTH_REDIRECT_URL)

  if (user) {
    return <Navigate to="/" replace />
  }

  const socialError = searchParams.get('social') === 'erro'
  const passwordReset = searchParams.get('reset') === '1'

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    const { error } = await signIn(email, password)
    if (!error) {
      navigate('/')
    } else {
      setErrorMsg('Credenciais inválidas.')
    }
  }

  const handleSocial = (provider: 'google' | 'facebook') => {
    setErrorMsg('')
    if (getBackendProvider() === 'api') {
      setErrorMsg('Login social não está disponível neste backend.')
      return
    }
    setSocialLoading(provider)
    try {
      // Sem popup: navega o próprio navegador até a página de autorização.
      // O retorno cai em /login?code=...&state=... (tratado por useOAuth2Redirect).
      startOAuth2(provider, OAUTH_REDIRECT_URL)
    } catch (err) {
      console.error('Falha ao iniciar login social:', err)
      setErrorMsg(
        'Não foi possível iniciar o login social. Verifique se o provedor está configurado no backend.',
      )
      setSocialLoading(null)
    }
  }

  // Durante o retorno do provedor (callback em andamento) não renderiza o form.
  if (hasOAuth2Callback()) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-4 animate-fade-in bg-gradient-to-br from-[#1B0F44] via-[#2A1B6E] to-[#0B1B4D]">
        <div className="flex flex-col items-center gap-3 text-slate-100">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 mb-2 animate-pulse">
            <Building2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-slate-200">Concluindo autenticação social…</p>
        </div>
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
          <CardTitle>Acesso ao Sistema</CardTitle>
          <CardDescription>Faça login com seu e-mail, LDAP ou redes sociais.</CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleLogin} className="space-y-4">
            {errorMsg && (
              <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-md border border-destructive/30">
                {errorMsg}
              </div>
            )}
            {passwordReset && (
              <div className="p-3 bg-green-50 text-green-700 text-sm rounded-md border border-green-100 flex gap-2 dark:bg-green-950/40 dark:text-green-300 dark:border-green-900">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>Senha redefinida com sucesso. Faça login com a nova senha.</span>
              </div>
            )}
            {socialError && (
              <div className="p-3 bg-amber-50 text-amber-700 text-sm rounded-md border border-amber-200 flex gap-2 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  O login social não pôde ser concluído. Se o problema persistir, peça ao
                  administrador para conferir as credenciais do provedor (client ID/secret) e a URL
                  de redirecionamento registrada no painel do Google/Facebook.
                </span>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="login-email">Email / Usuário LDAP</Label>
              <Input
                id="login-email"
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
                placeholder="exemplo@empresa.com"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Senha</Label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-primary hover:underline font-medium"
                >
                  Esqueceu a senha?
                </Link>
              </div>
              <PasswordInput
                id="login-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            <Button type="submit" className="w-full">
              Entrar no CRM
            </Button>
          </form>

          <div className="mt-4 text-center text-sm">
            Não tem uma conta?{' '}
            <Link to="/signup" className="text-primary hover:underline font-medium">
              Cadastre-se
            </Link>
          </div>

          <div className="mt-6 mb-6 flex items-center justify-between">
            <span className="border-b w-1/4"></span>
            <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
              Login Social
            </span>
            <span className="border-b w-1/4"></span>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              variant="outline"
              className="w-full relative"
              disabled={socialLoading !== null}
              onClick={() => handleSocial('google')}
            >
              <svg className="w-4 h-4 absolute left-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              {socialLoading === 'google' ? 'Redirecionando…' : 'Continuar com Google'}
            </Button>
            <Button
              variant="outline"
              className="w-full relative"
              disabled={socialLoading !== null}
              onClick={() => handleSocial('facebook')}
            >
              <svg
                className="w-4 h-4 absolute left-4 text-[#1877F2]"
                fill="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              {socialLoading === 'facebook' ? 'Redirecionando…' : 'Continuar com Facebook'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
