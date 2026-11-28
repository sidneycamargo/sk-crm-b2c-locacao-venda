import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Topbar } from '@/components/topbar'
import { AppSidebar } from '@/components/app-sidebar'

/**
 * Shell do app: topbar escura fixa + sidebar escura + fundo com gradiente
 * azul/roxo (referência Bitrix24). As páginas renderizam dentro do Outlet.
 */
export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="min-h-dvh bg-background">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-br from-[#1B0F44] via-[#2A1B6E] to-[#0B1B4D] dark:opacity-100 opacity-40"
      />
      <div className="relative z-10">
        <Topbar onToggleSidebar={() => setSidebarOpen((v) => !v)} />
        <AppSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="lg:pl-60 pt-14">
          <main className="p-4 lg:p-6 pb-10">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
