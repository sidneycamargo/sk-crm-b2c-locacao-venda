import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ChevronDown,
  Menu,
  Moon,
  Search,
  Sun,
  Bell,
  HelpCircle,
  Settings,
  LogOut,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useAuth } from '@/hooks/use-auth'
import { useAppearance } from '@/hooks/use-appearance'
import { usePermissions } from '@/hooks/use-permissions'

const MODULES = [
  { label: 'Negócios', to: '/crm' },
  { label: 'Contatos', to: '/contatos' },
  { label: 'Chat', to: '/chat' },
  { label: 'Configurações', to: '/configuracoes' },
]

/** Topbar escura fixa com logotipo, menu horizontal, busca e ações (padrão da referência). */
export function Topbar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const { user, signOut } = useAuth()
  const { settings, toggleTheme } = useAppearance()
  const { canViewCashFlow } = usePermissions()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const location = useLocation()

  // Fecha o menu do usuário ao clicar fora ou pressionar Escape.
  useEffect(() => {
    if (!userMenuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setUserMenuOpen(false)
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setUserMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [userMenuOpen])

  const displayName = user?.name || user?.email || 'Usuário'
  const initials = displayName.slice(0, 2).toUpperCase()

  const modules = canViewCashFlow
    ? [...MODULES, { label: 'Fluxo de Caixa', to: '/fluxo-de-caixa' }]
    : MODULES

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-14 flex items-center gap-2 bg-sidebar px-3 text-sidebar-foreground shadow-md">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden text-sidebar-foreground hover:bg-sidebar-accent"
        onClick={onToggleSidebar}
        aria-label="Alternar menu lateral"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <Link to="/" className="flex items-center gap-2 font-bold text-lg shrink-0 px-2">
        <span className="text-xl tracking-tight">B2C CRM</span>
      </Link>

      <nav aria-label="Módulos" className="hidden lg:flex items-center gap-1">
        {modules.map((m) => {
          const active =
            location.pathname.startsWith(m.to) && (m.to !== '/' || location.pathname === '/')
          return (
            <Link
              key={m.to}
              to={m.to}
              aria-current={active ? 'page' : undefined}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                active ? 'bg-primary text-primary-foreground' : 'hover:bg-sidebar-accent'
              }`}
            >
              {m.label}
            </Link>
          )
        })}
      </nav>

      <div className="flex-1" />

      <div className="relative hidden sm:block w-48 lg:w-64">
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
        className="text-sidebar-foreground hover:bg-sidebar-accent"
      >
        {settings.theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </Button>

      <Button
        variant="ghost"
        size="icon"
        aria-label="Notificações"
        className="relative hidden sm:inline-flex text-sidebar-foreground hover:bg-sidebar-accent"
      >
        <Bell className="h-5 w-5" />
        <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-chart-2" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        aria-label="Ajuda"
        className="hidden sm:inline-flex text-sidebar-foreground hover:bg-sidebar-accent"
      >
        <HelpCircle className="h-5 w-5" />
      </Button>

      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setUserMenuOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={userMenuOpen}
          aria-label="Menu do usuário"
          className="flex items-center gap-1 rounded-full p-0.5 hover:ring-2 hover:ring-sidebar-ring transition"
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
        {userMenuOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-48 rounded-md border bg-popover text-popover-foreground shadow-lg py-1"
          >
            <p className="truncate px-3 py-2 text-xs text-muted-foreground">{displayName}</p>
            <Link
              to="/configuracoes"
              role="menuitem"
              onClick={() => setUserMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent"
            >
              <Settings className="h-4 w-4" /> Configurações
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setUserMenuOpen(false)
                signOut()
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent text-left"
            >
              <LogOut className="h-4 w-4" /> Sair
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
