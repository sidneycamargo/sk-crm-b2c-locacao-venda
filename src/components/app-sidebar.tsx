import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Building2,
  Calendar,
  KanbanSquare,
  MessageCircle,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/hooks/use-auth'
import { usePermissions } from '@/hooks/use-permissions'

/**
 * Sidebar escura à esquerda com navegação de módulos, item ativo destacado e
 * bloco de destaque no rodapé (padrão da referência Bitrix24).
 */
export function AppSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const location = useLocation()
  const { user, signOut } = useAuth()
  const { canViewCashFlow } = usePermissions()
  const backdropRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open && backdropRef.current) backdropRef.current.focus()
  }, [open])

  const NAV = [
    { label: 'Messenger', to: '/chat', icon: MessageCircle },
    { label: 'Calendário', to: '/', icon: Calendar },
    { label: 'Dashboard', to: '/', icon: KanbanSquare, exact: true },
    { label: 'Negócios', to: '/crm', icon: KanbanSquare },
    { label: 'Clientes', to: '/contatos', icon: Users },
    ...(canViewCashFlow ? [{ label: 'Fluxo de Caixa', to: '/fluxo-de-caixa', icon: Wallet }] : []),
    { label: 'Configurações', to: '/configuracoes', icon: Settings },
  ]

  const content = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <nav aria-label="Módulos" className="flex-1 overflow-y-auto py-3 custom-scrollbar">
        {NAV.map((item) => {
          const active = item.exact
            ? location.pathname === item.to
            : location.pathname.startsWith(item.to)
          if (item.to === '/' && !('exact' in item)) return null
          return (
            <Link
              key={item.label}
              to={item.to}
              onClick={onClose}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'mx-2 mb-0.5 flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                active
                  ? 'bg-sidebar-accent text-sidebar-foreground'
                  : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <div className="rounded-lg bg-sidebar-accent p-3">
          <p className="truncate text-xs font-semibold">{user?.name || user?.email || 'Usuário'}</p>
          <p className="mt-0.5 truncate text-[11px] text-sidebar-foreground/60">{user?.email}</p>
          <button
            type="button"
            onClick={signOut}
            className="mt-2 w-full rounded-md bg-primary px-2 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition"
          >
            Sair
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop fixo */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 lg:block">{content}</aside>

      {/* Mobile: drawer com foco preso e fechamento por Escape */}
      <div
        ref={backdropRef}
        tabIndex={-1}
        role="presentation"
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        aria-hidden={!open}
        className={cn(
          'fixed inset-0 z-50 bg-black/50 transition-opacity lg:hidden motion-reduce:transition-none',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
      />
      <aside
        aria-label="Menu lateral"
        aria-hidden={!open}
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-60 transition-transform duration-200 lg:hidden motion-reduce:transition-none',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar menu lateral"
          className="absolute right-2 top-2 z-10 rounded-md p-1 text-sidebar-foreground/70 hover:bg-sidebar-accent"
        >
          <X className="h-5 w-5" />
        </button>
        {content}
      </aside>
    </>
  )
}

export function SidebarBrand() {
  return (
    <div className="flex h-14 items-center gap-2 px-4 border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
      <Building2 className="h-5 w-5" />
      <span className="font-bold tracking-tight">B2C CRM</span>
    </div>
  )
}
