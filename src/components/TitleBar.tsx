import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Barra de título dos modais do projeto: faixa azul-claro com o título à
 * esquerda e o botão fechar (X vermelho) à direita — mesmo padrão do TitleBar
 * das telas (/contatos, /tarefas, /fluxo-de-caixa).
 */

interface TitleBarProps {
  title: string
  onClose?: () => void
  className?: string
}

export function TitleBar({ title, onClose, className }: TitleBarProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    // Foco inicial no botão fechar dá um ponto de partida previsível no modal.
    closeRef.current?.focus()
  }, [])

  return (
    <div
      className={cn(
        'flex min-h-10 items-center justify-between gap-3 bg-sky-100 px-4 text-sm font-medium text-slate-800 dark:bg-sky-950 dark:text-sky-100',
        className,
      )}
    >
      <span className="truncate">{title}</span>
      {onClose && (
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="rounded p-1 text-red-600 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-red-400 dark:hover:bg-red-950"
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  )
}
