import { useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ChevronDown,
  Moon,
  Search,
  Sun,
  Bell,
  HelpCircle,
  Settings,
  LogOut,
  Menu,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useAuth } from '@/hooks/use-auth'
import { useAppearance } from '@/hooks/use-appearance'
import { usePermissions } from '@/hooks/use-permissions'
import { useOverflowCount } from '@/hooks/use-overflow-count'
import { filterNavigationByModules } from '@/hooks/use-module-navigation'
import { useModuleSettings } from '@/lib/crm/module-settings'
import { TopbarMoreDropdown, triggerClass } from '@/components/topbar-more-menu'
import {
  COMING_SOON_ROUTE,
  TOPBAR_MENUS,
  resolveActiveSection,
  type TopbarItem,
} from '@/lib/navigation'

/**
 * Topbar = menu DA SEÇÃO ativa na sidebar (padrão Bitrix24): cada item abre um
 * dropdown, a aba ativa fica com "pill" realçado. Nenhum item aqui se repete
 * na sidebar. Ação/tema/usuário ficam à direita.
 */

/**
 * Item da topbar: clique abre o dropdown com os sub-itens, e cada sub-item
 * navega para a sua rota. Sub-itens sem permissão (ex.: Fluxo de Caixa para
 * vendedor/instalador) já chegam filtrados via visibleMenu.
 */
function SectionMenuDropdown({ item, active }: { item: TopbarItem; active: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-haspopup="menu" className={triggerClass(active)}>
          {item.label}
          <ChevronDown className="h-3.5 w-3.5 opacity-70" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {item.children?.map((child) => (
          <DropdownMenuItem key={child.label + child.to} asChild>
            <Link to={child.to}>{child.label}</Link>
          </DropdownMenuItem>
        ))}
        {(!item.children || item.children.length === 0) && (
          <DropdownMenuItem disabled>Sem sub-itens</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function Topbar({
  onToggleSidebar,
  sidebarCollapsed = false,
}: {
  onToggleSidebar: () => void
  /** Sidebar recolhida (só ícones): a coluna do logo acompanha a largura w-16. */
  sidebarCollapsed?: boolean
}) {
  const { user, signOut } = useAuth()
  const { settings, toggleTheme } = useAppearance()
  const { canViewCashFlow } = usePermissions()
  const location = useLocation()
  const navRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)

  const section = resolveActiveSection(location.pathname)
  const menu = TOPBAR_MENUS[section] ?? []
  const { settings: moduleSettings } = useModuleSettings()

  // Sub-itens que exigem permissão (ex.: Fluxo de Caixa) são filtrados aqui:
  // vendedor/instalador não os veem no menu. Itens de módulos desligados
  // (ex.: E-mail, Calendário) também são escondidos, por tenant.
  const visibleMenu = menu
    .filter((item) => item.label !== 'Fluxo de Caixa' || canViewCashFlow)
    .map((item) =>
      item.children
        ? {
            ...item,
            children: filterNavigationByModules(
              item.children.filter((child) => child.label !== 'Fluxo de Caixa' || canViewCashFlow),
              moduleSettings,
            ),
          }
        : item,
    )
    .map((item) =>
      item.children ? item : (filterNavigationByModules([item], moduleSettings)[0] ?? item),
    )
    .filter((item) => item.children?.length !== 0 || !item.children)

  const displayName = user?.name || user?.email || 'Usuário'
  const initials = displayName.slice(0, 2).toUpperCase()

  // Item ativo: rota atual dentro do menu da seção (prefixo).
  const activeItem = menu.find(
    (m) =>
      m.to !== '/em-breve' &&
      (location.pathname === m.to || location.pathname.startsWith(m.to + '/')),
  )

  // Itens que não cabem na largura da barra vão para o "Mais" (com o próprio
  // "Mais" da seção, quando existir, ou um "Mais" criado só para o overflow).
  const mais = visibleMenu.find((item) => item.label === 'Mais')
  const regular = visibleMenu.filter((item) => item !== mais)
  const host: TopbarItem = mais ?? { label: 'Mais', to: COMING_SOON_ROUTE, children: [] }
  const fit = useOverflowCount({
    containerRef: navRef,
    measureRef,
    itemCount: regular.length,
    hostAlwaysVisible: Boolean(mais),
    gap: 4,
    key: visibleMenu.map((item) => item.label).join('|'),
  })
  const shown = regular.slice(0, fit)
  const overflow = regular.slice(fit)
  const showHost = Boolean(mais) || overflow.length > 0
  const hostActive = Boolean(activeItem) && overflow.some((item) => item.to === activeItem?.to)

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-14 flex items-stretch bg-sidebar pl-3 lg:pl-0 text-sidebar-foreground shadow-md">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden self-center text-sidebar-foreground hover:bg-sidebar-accent"
        onClick={onToggleSidebar}
        aria-label="Abrir menu lateral"
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Logo na mesma coluna (240px) da sidebar, na mesma altura da barra */}
      <Link
        to="/"
        className={`hidden sm:flex items-center gap-2 font-bold shrink-0 px-4 lg:border-r lg:border-sidebar-border text-sidebar-foreground ${
          sidebarCollapsed ? 'lg:w-16 lg:justify-center lg:px-0' : 'lg:w-60'
        }`}
        aria-label="Início — B2C CRM"
      >
        {sidebarCollapsed ? (
          <>
            <span aria-hidden="true" className="hidden text-base tracking-tight lg:inline">
              B2C
            </span>
            <span className="text-base tracking-tight lg:sr-only">B2C CRM</span>
          </>
        ) : (
          <span className="text-base tracking-tight">B2C CRM</span>
        )}
      </Link>

      {/* Área de conteúdo: mesma largura/margem do <main> para alinhar com as telas */}
      <div className="flex-1 min-w-0 h-full">
        <div className="mx-auto flex h-full w-full max-w-7xl items-center gap-2 px-4 sm:px-6">
          {/* Menu da seção ativa (muda conforme a sidebar) */}
          <div ref={navRef} className="relative flex flex-1 min-w-0 items-center">
            <nav aria-label="Menu da seção" className="min-w-0 overflow-hidden">
              <div className="flex items-center gap-1">
                {shown.map((item) => {
                  const active = activeItem?.to === item.to
                  // Item sem sub-itens (ex.: Clientes) é link direto; os demais abrem dropdown.
                  if (!item.children || item.children.length === 0) {
                    return (
                      <Link
                        key={item.label}
                        to={item.to}
                        className={triggerClass(active)}
                        aria-current={active ? 'page' : undefined}
                      >
                        {item.label}
                      </Link>
                    )
                  }
                  return <SectionMenuDropdown key={item.label} item={item} active={active} />
                })}
                {showHost && (
                  <TopbarMoreDropdown host={host} overflow={overflow} active={hostActive} />
                )}
              </div>
            </nav>
            {/* Medição oculta: renderiza todos os itens para saber a largura de cada um. */}
            <div
              ref={measureRef}
              aria-hidden="true"
              className="pointer-events-none invisible absolute left-0 top-0 flex items-center gap-1 whitespace-nowrap"
            >
              {regular.map((item) => (
                <span key={item.label} className={triggerClass(false)}>
                  {item.label}
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                </span>
              ))}
              <span className={triggerClass(false)}>
                {host.label}
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </span>
            </div>
          </div>

          <div className="relative hidden xl:block w-44 shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sidebar-foreground/60" />
            <Input
              type="search"
              placeholder="pesquisa"
              aria-label="Pesquisa global"
              className="pl-9 h-9 bg-sidebar-accent border-sidebar-border text-sidebar-foreground placeholder:text-sidebar-foreground/50"
            />
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={settings.theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            className="text-sidebar-foreground hover:bg-sidebar-accent shrink-0"
          >
            {settings.theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            aria-label="Notificações"
            className="relative hidden sm:inline-flex text-sidebar-foreground hover:bg-sidebar-accent shrink-0"
          >
            <Bell className="h-5 w-5" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-chart-2" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            aria-label="Ajuda"
            className="hidden sm:inline-flex text-sidebar-foreground hover:bg-sidebar-accent shrink-0"
          >
            <HelpCircle className="h-5 w-5" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Menu do usuário"
                className="flex items-center gap-1 rounded-full p-0.5 hover:ring-2 hover:ring-sidebar-ring transition outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage
                    src={`https://img.usecurling.com/ppl/thumbnail?seed=${user?.id ?? 'u'}`}
                    alt=""
                  />
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <ChevronDown className="h-4 w-4 text-sidebar-foreground/70" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="truncate text-xs text-muted-foreground">
                {displayName}
              </DropdownMenuLabel>
              <DropdownMenuItem asChild>
                <Link to="/configuracoes">
                  <Settings className="h-4 w-4" /> Configurações
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => signOut()}>
                <LogOut className="h-4 w-4" /> Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
