import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Barra de título do projeto (telas e modais): faixa azul-claro com ícone e
 * título à esquerda (e descrição opcional) e o botão fechar (X vermelho) à
 * direita. fullBleed encosta a barra no topo do painel do Layout via
 * .full-bleed (ver main.css; o <main> do Layout leva container-inline-size).
 */

interface TitleBarProps {
  title: string
  /** Texto de apoio exibido ao lado do título. */
  description?: string
  icon?: ReactNode
  onClose?: () => void
  /** Texto acessível do botão fechar (padrão "Fechar"). */
  closeLabel?: string
  /** Encosta a barra no topo do painel do Layout (telas, não modais). */
  fullBleed?: boolean
  className?: string
  children?: ReactNode
}

export function TitleBar({
  title,
  description,
  icon,
  onClose,
  closeLabel,
  fullBleed,
  className,
  children,
}: TitleBarProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    // Foco inicial no botão fechar dá um ponto de partida previsível no modal.
    // Em telas fullBleed não roubamos o foco do conteúdo.
    if (!fullBleed) closeRef.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      className={cn(
        'flex min-h-10 items-center justify-between gap-3 bg-sky-100 px-4 text-sm font-medium text-slate-800 dark:bg-sky-950 dark:text-sky-100',
        fullBleed && 'full-bleed -mt-6 rounded-t-xl',
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        {icon}
        <div className="flex min-w-0 flex-col">
          <span className="truncate">{title}</span>
          {description && (
            <span className="truncate text-xs font-normal text-slate-600 dark:text-sky-200/80">
              {description}
            </span>
          )}
        </div>
      </div>
      {children}
      {onClose && (
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={closeLabel ?? 'Fechar'}
          className="rounded p-1 text-red-600 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-red-400 dark:hover:bg-red-950"
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  )
}
