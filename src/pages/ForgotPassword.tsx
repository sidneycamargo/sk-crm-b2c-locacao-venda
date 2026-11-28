import { useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Building2, ArrowLeft } from 'lucide-react'
import { extractFieldErrors } from '@/lib/pocketbase/errors'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const { requestPasswordReset } = useAuth()

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setFieldErrors({})
    setLoading(true)

    const { error } = await requestPasswordReset(email)
    setLoading(false)

    if (!error) {
      setIsSubmitted(true)
    } else {
      const extracted = extractFieldErrors(error)
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted)
      } else {
        setErrorMsg('Ocorreu um erro ao solicitar a recuperação. Verifique o email informado.')
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4 animate-fade-in">
      <div className="mb-8 flex flex-col items-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground mb-4 shadow-md">
          <Building2 className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold">B2C CRM</h1>
      </div>
      <Card className="w-full max-w-sm shadow-xl border-slate-200">
        <CardHeader className="text-center pb-2">
          <CardTitle>Recuperar Senha</CardTitle>
          <CardDescription>
            Informe seu email para receber um link de redefinição de senha.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          {isSubmitted ? (
            <div className="text-center space-y-4">
              <div className="p-3 bg-green-50 text-green-700 text-sm rounded-md border border-green-100">
                Se houver uma conta associada a este email, você receberá um link de redefinição em
                breve.
              </div>
              <Button asChild variant="outline" className="w-full">
                <Link to="/login">Voltar ao Login</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-100">
                  {errorMsg}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="reset-email">Email</Label>
                <Input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="exemplo@empresa.com"
                />
                {fieldErrors.email && <p className="text-xs text-red-500">{fieldErrors.email}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Enviando...' : 'Enviar Link de Recuperação'}
              </Button>
              <div className="mt-4 text-center">
                <Link
                  to="/login"
                  className="text-sm text-slate-500 hover:text-primary flex items-center justify-center gap-1 font-medium"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Voltar ao login
                </Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
