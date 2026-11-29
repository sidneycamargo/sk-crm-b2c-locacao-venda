import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TitleBarProps {
  /** Texto principal do título (exigência: destacado, à esquerda). */
  title: string
  /** Texto de apoio opcional abaixo do título. */
  description?: string
  /** Botão X com fundo vermelho à direita (padrão: visível). */
  onClose?: () => void
  /** Ícone opcional exibido antes do título. */
  icon?: React.ReactNode
  /** Rótulo acessível do botão X. */
  closeLabel?: string
  /** Ações extras alinhadas à direita, antes do botão X (ex.: botão Criar). */
  actions?: React.ReactNode
  className?: string
  children?: React.ReactNode
}

/**
 * Barra de título padrão dos cadastros, consultas e modais (pedido do
 * usuário): faixa em tom azul claro no início da tela, título destacado à
 * esquerda e ações (com o X vermelho) justificadas à direita.
 */
export function TitleBar({
  title,
  description,
  onClose,
  icon,
  closeLabel,
  actions,
  className,
  children,
}: TitleBarProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 rounded-lg border border-sky-200 bg-sky-100 px-4 py-3 dark:border-sky-900 dark:bg-sky-950/60',
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="flex items-center gap-2 truncate text-lg font-bold tracking-tight text-sky-900 dark:text-sky-100">
          {icon}
          <span className="truncate">{title}</span>
        </h1>
        {description ? (
          <p className="truncate text-sm text-sky-700/80 dark:text-sky-300/80">{description}</p>
        ) : null}
        {children}
      </div>
      {actions || onClose ? (
        <div className="flex shrink-0 items-center gap-3">
          {actions}
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel ?? 'Fechar'}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-red-600 text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export default TitleBar
