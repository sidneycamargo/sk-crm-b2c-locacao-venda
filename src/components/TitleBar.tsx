import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

interface TitleBarProps {
  /** Texto do título em negrito. */
  title: string
  /** Ícone decorativo exibido antes do título (opcional). */
  icon?: React.ReactNode
  /** Botão X vermelho à direita. Em página inteira, omitir `onClose`. */
  onClose?: () => void
  /** Texto acessível do botão fechar (padrão: "Fechar"). */
  closeLabel?: string
  /** Conteúdo extra à direita, antes do X (ex.: botões de ação). */
  actions?: React.ReactNode
  className?: string
}

/**
 * Barra de título padrão do CRM (modelo do usuário): faixa azul claríssima
 * ocupando o topo da tela/modal, título em negrito com ícone à esquerda e,
 * em modais, botão X vermelho arredondado no lado direito.
 *
 * - Modal: <TitleBar title="..." onClose={...} icon={<Shield .../>} />
 * - Página inteira: <TitleBar title="..." icon={...} /> (sem X)
 *
 * Em Dialog, usar no lugar de DialogHeader (o DialogContent do template já
 * esconde o X nativo quando há um filho com role="dialog"... ver dialog.tsx).
 *
 * O texto do título é propriedade do dono da tela (string estática do código);
 * o componente nunca renderiza HTML vindo de dados.
 */
export function TitleBar({
  title,
  icon,
  onClose,
  closeLabel = 'Fechar',
  actions,
  className,
}: TitleBarProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-t-lg border-b border-sky-200/70 bg-sky-100/70 px-4 py-2.5 dark:border-sky-900/60 dark:bg-sky-950/50',
        className,
      )}
    >
      {icon ? <span className="shrink-0 text-sky-700 dark:text-sky-300">{icon}</span> : null}
      <h2 className="min-w-0 flex-1 truncate text-base font-bold text-sky-950 dark:text-sky-100">
        {title}
      </h2>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      {onClose ? (
        <Button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="h-7 w-7 shrink-0 rounded-md bg-red-600 p-0 text-white shadow-sm hover:bg-red-700 focus-visible:ring-red-600 focus-visible:ring-offset-red-100 dark:focus-visible:ring-offset-sky-950"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  )
}
