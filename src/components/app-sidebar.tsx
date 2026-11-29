import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen, Settings, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/hooks/use-auth'
import { createElement } from 'react'
import { filterNavigationByModules } from '@/hooks/use-module-navigation'
import { useModuleSettings } from '@/lib/crm/module-settings'
import { SIDEBAR_FOOTER, SIDEBAR_GROUPS, type SidebarGroup } from '@/lib/navigation'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

/**
 * Sidebar esquerda = MENU PRINCIPAL (padrão Bitrix24): grupos com cabeçalho
 * recolhível, itens com ícone, badge de não lidas no Messenger e
 * Configurações isolado no rodapé. Nenhum item aqui se repete na topbar.
 *
 * No desktop ela pode recolher para só ícones (`collapsed`): os rótulos viram
 * texto para leitores de tela e tooltip ao passar o mouse / focar.
 */

function SidebarLink({
  label,
  to,
  icon,
  badge,
  active,
  collapsed,
  onClick,
}: {
  label: string
  to?: string
  icon: any
  badge?: number
  active: boolean
  collapsed: boolean
  onClick?: () => void
}) {
  const hasBadge = typeof badge === 'number' && badge > 0

  const className = cn(
    'mx-2 mb-0.5 flex items-center rounded-md text-sm font-medium transition-colors motion-reduce:transition-none',
    collapsed ? 'relative justify-center px-0 py-2.5' : 'gap-3 px-3 py-2',
    active
      ? 'bg-sidebar-accent text-sidebar-foreground font-semibold'
      : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
  )

  const inner = (
    <>
      {createElement(icon, { className: 'h-4 w-4 shrink-0' })}
      <span className={collapsed ? 'sr-only' : 'flex-1 truncate'}>{label}</span>
      {hasBadge &&
        (collapsed ? (
          <span
            className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-red-500"
            aria-hidden="true"
          />
        ) : (
          <span
            className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white"
            aria-label={`${badge} não lidas`}
          >
            {badge}
          </span>
        ))}
      {hasBadge && collapsed && <span className="sr-only">{`${badge} não lidas`}</span>}
    </>
  )

  const element = !to ? (
    <span
      className={cn(className, 'cursor-default opacity-70')}
      aria-disabled="true"
      tabIndex={collapsed ? 0 : undefined}
    >
      {inner}
    </span>
  ) : (
    <Link
      to={to}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        className,
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
      )}
    >
      {inner}
    </Link>
  )

  if (!collapsed) return element

  return (
    <Tooltip>
      <TooltipTrigger asChild>{element}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  )
}

function SidebarCollapsibleGroup({
  group,
  collapsed,
}: {
  group: SidebarGroup
  collapsed: boolean
}) {
  const [open, setOpen] = useState(true)
  const location = useLocation()
  const panelId = `sidebar-group-${group.id}`

  // Recolhida: sem cabeçalho visível (só um separador); os itens ficam sempre à mostra.
  if (collapsed) {
    return (
      <li>
        <div aria-hidden="true" className="mx-3 my-2 h-px bg-sidebar-border" />
        <h2 className="sr-only">{group.label}</h2>
        <ul id={panelId} role="list" className="pb-1">
          {group.items.map((item) => (
            <li key={item.label}>
              <SidebarLink
                label={item.label}
                to={item.to}
                icon={item.icon}
                badge={item.badge}
                active={!!item.to && location.pathname.startsWith(item.to)}
                collapsed
              />
            </li>
          ))}
        </ul>
      </li>
    )
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-2 rounded-md px-4 py-2 text-left text-[13px] font-semibold text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors"
      >
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 transition-transform motion-reduce:transition-none',
            !open && '-rotate-90',
          )}
        />
        <span className="truncate">{group.label}</span>
      </button>
      {open && (
        <ul id={panelId} role="list" className="pb-1">
          {group.items.map((item) => (
            <li key={item.label}>
              <SidebarLink
                label={item.label}
                to={item.to}
                icon={item.icon}
                badge={item.badge}
                active={!!item.to && location.pathname.startsWith(item.to)}
                collapsed={false}
              />
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

export function AppSidebar({
  open,
  onClose,
  unreadCount,
  collapsed = false,
  onToggleCollapsed,
}: {
  open: boolean
  onClose: () => void
  unreadCount: number
  /** Modo só ícones (vale apenas para o desktop). */
  collapsed?: boolean
  onToggleCollapsed?: () => void
}) {
  const location = useLocation()
  const { user, signOut } = useAuth()
  const backdropRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open && backdropRef.current) backdropRef.current.focus()
  }, [open])

  const { settings: moduleSettings } = useModuleSettings()

  const groups = SIDEBAR_GROUPS.map((group) =>
    group.id === 'collaboration'
      ? {
          ...group,
          items: group.items.map((item) =>
            item.label === 'Messenger' ? { ...item, badge: unreadCount } : item,
          ),
        }
      : group,
  ).map((group) => ({ ...group, items: filterNavigationByModules(group.items, moduleSettings) }))

  const content = (collapsedMode: boolean) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <nav aria-label="Menu principal" className="flex-1 overflow-y-auto py-3 custom-scrollbar">
        <ul role="list">
          {groups.map((group) => (
            <SidebarCollapsibleGroup key={group.id} group={group} collapsed={collapsedMode} />
          ))}
        </ul>
      </nav>

      <div className="border-t border-sidebar-border p-2">
        <SidebarLink
          label={SIDEBAR_FOOTER.label}
          to={SIDEBAR_FOOTER.to}
          icon={SIDEBAR_FOOTER.icon}
          active={location.pathname.startsWith(SIDEBAR_FOOTER.to!)}
          collapsed={collapsedMode}
          onClick={onClose}
        />
      </div>

      {collapsedMode ? (
        <div className="flex justify-center border-t border-sidebar-border p-2">
          <button
            type="button"
            onClick={signOut}
            aria-label="Sair"
            title="Sair"
            className="rounded-md p-2 text-sidebar-foreground/80 hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="border-t border-sidebar-border p-3">
          <div className="rounded-lg bg-sidebar-accent p-3">
            <p className="truncate text-xs font-semibold">
              {user?.name || user?.email || 'Usuário'}
            </p>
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
      )}
    </div>
  )

  return (
    <TooltipProvider delayDuration={200}>
      {/* Desktop fixo: largura acompanha o modo recolhido (w-16 ↔ w-60) */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden pt-14 lg:block',
          collapsed ? 'w-16' : 'w-60',
        )}
      >
        {onToggleCollapsed && (
          <div
            className={cn(
              'flex h-10 items-center bg-sidebar px-2',
              collapsed ? 'justify-center' : 'justify-end',
            )}
          >
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
              aria-expanded={!collapsed}
              title={collapsed ? 'Expandir menu' : 'Recolher menu'}
              className="rounded-md p-1.5 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        )}
        <div
          className={cn('overflow-hidden', onToggleCollapsed ? 'h-[calc(100%-2.5rem)]' : 'h-full')}
        >
          {content(collapsed)}
        </div>
      </aside>

      {/* Mobile: drawer com fechamento por Escape */}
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
        {content(false)}
      </aside>
    </TooltipProvider>
  )
}

export function SidebarBrand() {
  return (
    <div className="flex h-14 items-center gap-2 px-4 border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
      <span className="font-bold tracking-tight">B2C CRM</span>
    </div>
  )
}
