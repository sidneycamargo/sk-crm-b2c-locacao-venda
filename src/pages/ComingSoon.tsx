import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Construction } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SIDEBAR_GROUPS } from '@/lib/navigation'

/**
 * Página "em breve" para itens do menu que ainda não têm tela própria.
 * Título definido pela rota de origem (state.from) ou inferido do menu.
 */
export default function ComingSoon() {
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from

  const label =
    from ?? SIDEBAR_GROUPS.flatMap((g) => g.items).find((i) => i.label)?.label ?? 'Recurso'

  useEffect(() => {
    document.title = `${label} | B2C CRM`
  }, [label])

  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-xl border bg-card p-10 text-center shadow-sm min-h-[50dvh] animate-fade-in">
      <div className="rounded-full bg-muted p-4">
        <Construction className="h-8 w-8 text-muted-foreground" aria-hidden />
      </div>
      <h1 className="text-2xl font-bold tracking-tight">{label} está em breve</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Este módulo do padrão Bitrix24 ainda será implementado no CRM. Enquanto isso, continue
        usando Negócios, Clientes, Messenger e Configurações.
      </p>
      <Button asChild>
        <a href="/crm">Ir para Negócios</a>
      </Button>
    </div>
  )
}
