import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  KanbanSquare,
  Users,
  MessageSquare,
  BarChart3,
  Settings,
  Building2,
  Wallet,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/hooks/use-auth'
import { usePermissions } from '@/hooks/use-permissions'
import type { LucideIcon } from 'lucide-react'

interface NavItem {
  name: string
  href: string
  icon: LucideIcon
  badge?: string
  requiresCashFlowPermission?: boolean
}

const navigation: NavItem[] = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'CRM (Negócios)', href: '/crm', icon: KanbanSquare },
  { name: 'Contatos', href: '/contatos', icon: Users },
  { name: 'Chat Unificado', href: '/chat', icon: MessageSquare, badge: '3' },
  {
    name: 'Fluxo de Caixa',
    href: '/fluxo-de-caixa',
    icon: Wallet,
    requiresCashFlowPermission: true,
  },
  { name: 'Relatórios', href: '/relatorios', icon: BarChart3 },
  { name: 'Configurações', href: '/configuracoes', icon: Settings },
]

export function AppSidebar() {
  const location = useLocation()
  const { state } = useSidebar()
  const { signOut } = useAuth()
  const { canViewCashFlow, loading: loadingPerms } = usePermissions()
  const visibleNavigation = navigation.filter(
    (item) => !item.requiresCashFlowPermission || (canViewCashFlow && !loadingPerms),
  )

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border h-16 flex justify-center px-4">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 w-full outline-none hover:bg-sidebar-accent p-2 rounded-md transition-colors">
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Building2 className="size-4" />
            </div>
            {state === 'expanded' && (
              <div className="flex flex-col items-start text-sm">
                <span className="font-semibold text-sidebar-foreground">Bitrix Corp</span>
                <span className="text-xs text-sidebar-foreground/70">Matriz SP</span>
              </div>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[200px]">
            <DropdownMenuItem>Bitrix Corp (Matriz SP)</DropdownMenuItem>
            <DropdownMenuItem>Bitrix Filial (RJ)</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={signOut}
              className="text-red-600 focus:text-red-600 cursor-pointer"
            >
              Sair do Sistema
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleNavigation.map((item) => (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton
                    asChild
                    isActive={location.pathname === item.href}
                    tooltip={item.name}
                  >
                    <Link to={item.href} className="flex items-center gap-3">
                      <item.icon className="size-5" />
                      <span>{item.name}</span>
                      {item.badge && state === 'expanded' && (
                        <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground font-medium">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
