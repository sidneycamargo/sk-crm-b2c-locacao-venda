import { useState, type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { AppSidebar } from '@/components/app-sidebar'
import { Topbar } from '@/components/topbar'
import { useUnreadCount } from '@/hooks/use-unread'
import { useSidebarCollapsed } from '@/hooks/use-sidebar-collapsed'

/**
 * Shell do app no padrão Bitrix24:
 *  - topbar fixa no topo (menu da seção + ações à direita);
 *  - sidebar esquerda fixa abaixo da topbar (menu principal), recolhível
 *    para só ícones (preferência salva no localStorage);
 *  - a área de trabalho é um painel arredondado, flutuante, sobre um fundo
 *    escuro, com margem em relação à sidebar e à topbar.
 */
export function Layout({ children }: { children?: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { collapsed, toggle } = useSidebarCollapsed()
  const unread = useUnreadCount()

  return (
    <div className="min-h-dvh bg-[hsl(215_28%_12%)] dark:bg-[hsl(222_60%_2%)]">
      <Topbar onToggleSidebar={() => setSidebarOpen((v) => !v)} sidebarCollapsed={collapsed} />
      <AppSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        unreadCount={unread}
        collapsed={collapsed}
        onToggleCollapsed={toggle}
      />
      <main className={`overflow-x-clip pt-14 ${collapsed ? 'lg:pl-16' : 'lg:pl-60'}`}>
        {/* Folga em volta do painel. */}
        <div className="p-3 sm:p-4">
          {/* O painel é o container query (classe em main.css — Tailwind 3 não tem a
              utility): dá ao .full-bleed uma referência com a largura da área de
              trabalho. overflow-clip (e não hidden) mantém o sticky do formulário. */}
          <div className="container-inline-size flex min-h-[calc(100dvh-5.5rem)] flex-col overflow-clip rounded-2xl bg-background shadow-2xl ring-1 ring-black/20">
            <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
              {children ?? <Outlet />}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
