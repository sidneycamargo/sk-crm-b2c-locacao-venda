import { ShieldAlert } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Link } from 'react-router-dom'

export default function AccessDenied() {
  return (
    <div className="flex items-center justify-center py-16 animate-fade-in">
      <Card className="max-w-md w-full text-center">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
            <ShieldAlert className="h-6 w-6 text-red-500" aria-hidden="true" />
          </div>
          <CardTitle>Acesso negado</CardTitle>
          <CardDescription>
            Você não tem permissão para acessar este módulo. Somente administradores e gestores
            podem visualizar o Fluxo de Caixa. Se você acredita que isso é um erro, fale com o
            administrador da sua empresa.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link to="/">Voltar ao início</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
