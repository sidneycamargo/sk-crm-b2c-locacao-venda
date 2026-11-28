import { useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { useNavigate, Navigate, Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Building2 } from 'lucide-react'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { PasswordInput } from '@/components/PasswordInput'

export default function SignUp() {
  const [formData, setFormData] = useState({
    companyName: '',
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [errorMsg, setErrorMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const { signUpWithTenant, user } = useAuth()
  const navigate = useNavigate()

  if (user) {
    return <Navigate to="/" replace />
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setFieldErrors({})

    if (formData.password !== formData.confirmPassword) {
      setFieldErrors({ confirmPassword: 'As senhas não coincidem.' })
      return
    }

    setLoading(true)
    const { error } = await signUpWithTenant({
      companyName: formData.companyName,
      fullName: formData.fullName,
      email: formData.email,
      password: formData.password,
    })
    setLoading(false)

    if (!error) {
      navigate('/')
    } else {
      const extracted = extractFieldErrors(error)
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted)
      } else {
        setErrorMsg('Ocorreu um erro ao criar a conta. Verifique os dados e tente novamente.')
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
          <CardTitle>Criar Conta</CardTitle>
          <CardDescription>Cadastre sua empresa e comece a usar o sistema.</CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSignUp} className="space-y-4">
            {errorMsg && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-100">
                {errorMsg}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="signup-company">Nome da Empresa</Label>
              <Input
                id="signup-company"
                name="companyName"
                autoComplete="organization"
                value={formData.companyName}
                onChange={handleChange}
                required
              />
              {fieldErrors.companyName && (
                <p className="text-xs text-red-500">{fieldErrors.companyName}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-name">Seu Nome Completo</Label>
              <Input
                id="signup-name"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
                autoComplete="name"
              />
              {fieldErrors.fullName && (
                <p className="text-xs text-red-500">{fieldErrors.fullName}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-email">Email</Label>
              <Input
                id="signup-email"
                type="email"
                name="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                required
                placeholder="exemplo@empresa.com"
              />
              {fieldErrors.email && <p className="text-xs text-red-500">{fieldErrors.email}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-password">Senha</Label>
              <PasswordInput
                id="signup-password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                autoComplete="new-password"
              />
              {fieldErrors.password && (
                <p className="text-xs text-red-500">{fieldErrors.password}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-confirm-password">Confirmar Senha</Label>
              <PasswordInput
                id="signup-confirm-password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                autoComplete="new-password"
              />
              {fieldErrors.confirmPassword && (
                <p className="text-xs text-red-500">{fieldErrors.confirmPassword}</p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Criando conta...' : 'Cadastrar'}
            </Button>
          </form>

          <div className="mt-4 text-center text-sm">
            Já tem uma conta?{' '}
            <Link to="/login" className="text-primary hover:underline font-medium">
              Fazer login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
