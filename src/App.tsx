import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import { usePermissions } from '@/hooks/use-permissions'
import { Layout } from '@/components/Layout'
import Index from '@/pages/Index'
import Login from '@/pages/Login'
import SignUp from '@/pages/SignUp'
import ForgotPassword from '@/pages/ForgotPassword'
import NotFound from '@/pages/NotFound'
import AccessDenied from '@/pages/AccessDenied'
import ComingSoon from '@/pages/ComingSoon'
import Contacts from '@/pages/Contacts'
import ContactForm from '@/pages/ContactForm'
import CRM from '@/pages/CRM'
import Chat from '@/pages/Chat'
import CashFlow from '@/pages/CashFlow'
import Settings from '@/pages/Settings'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-muted-foreground">
        Carregando…
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return <Layout>{children}</Layout>
}

function CashFlowRouteGuard({ children }: { children: React.ReactNode }) {
  const { canViewCashFlow, loading } = usePermissions()
  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-muted-foreground">
        Carregando…
      </div>
    )
  }
  if (!canViewCashFlow) return <AccessDenied />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route
        path="/"
        element={
          <RequireAuth>
            <Index />
          </RequireAuth>
        }
      />
      <Route
        path="/crm"
        element={
          <RequireAuth>
            <CRM />
          </RequireAuth>
        }
      />
      <Route path="/negocios" element={<Navigate to="/crm" replace />} />
      <Route
        path="/contatos"
        element={
          <RequireAuth>
            <Contacts />
          </RequireAuth>
        }
      />
      <Route
        path="/contatos/novo"
        element={
          <RequireAuth>
            <ContactForm />
          </RequireAuth>
        }
      />
      <Route
        path="/chat"
        element={
          <RequireAuth>
            <Chat />
          </RequireAuth>
        }
      />
      <Route
        path="/fluxo-de-caixa"
        element={
          <RequireAuth>
            <CashFlowRouteGuard>
              <CashFlow />
            </CashFlowRouteGuard>
          </RequireAuth>
        }
      />
      <Route
        path="/configuracoes"
        element={
          <RequireAuth>
            <Settings />
          </RequireAuth>
        }
      />
      <Route
        path="/em-breve"
        element={
          <RequireAuth>
            <ComingSoon />
          </RequireAuth>
        }
      />
      <Route path="/settings" element={<Navigate to="/configuracoes" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
