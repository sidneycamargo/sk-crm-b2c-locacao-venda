import { Outlet } from 'react-router-dom'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar } from './app-sidebar'
import { Topbar } from './topbar'

export function Layout() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex flex-col min-h-screen overflow-hidden bg-slate-50/50">
        <Topbar />
        <main className="flex-1 overflow-auto p-4 md:p-6 custom-scrollbar">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
