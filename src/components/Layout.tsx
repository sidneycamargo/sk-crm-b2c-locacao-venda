import { useState, type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { AppSidebar } from '@/components/app-sidebar'
import { Topbar } from '@/components/topbar'
import { useUnreadCount } from '@/hooks/use-unread'

/**
 * Shell do app no padrão Bitrix24:
 *  - topbar fixa no topo (menu da seção + ações à direita);
 *  - sidebar esquerda fixa abaixo da topbar (menu principal);
 *  - conteúdo rola na área restante.
 */
export function Layout({ children }: { children?: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const unread = useUnreadCount()

  return (
    <div className="min-h-dvh bg-background">
      <Topbar onToggleSidebar={() => setSidebarOpen((v) => !v)} />
      <AppSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} unreadCount={unread} />
      {/* container query real (classe em main.css — Tailwind 3 não tem a
          utility): dá ao .full-bleed uma referência com a largura já
          descontada a sidebar — usado pela TitleBar de borda a borda */}
      <main className="container-inline-size overflow-x-clip lg:pl-60 pt-14">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">{children ?? <Outlet />}</div>
      </main>
    </div>
  )
}
