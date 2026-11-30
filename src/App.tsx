import { Component, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/hooks/use-auth'
import { useAppearanceBoot } from '@/hooks/use-appearance'
import { usePermissions } from '@/hooks/use-permissions'
import { Layout } from '@/components/Layout'
import Index from '@/pages/Index'
import Login from '@/pages/Login'
import SignUp from '@/pages/SignUp'
import ForgotPassword from '@/pages/ForgotPassword'
import ResetPassword from '@/pages/ResetPassword'
import NotFound from '@/pages/NotFound'
import AccessDenied from '@/pages/AccessDenied'
import ComingSoon from '@/pages/ComingSoon'
import Contacts from '@/pages/Contacts'
import ContactForm from '@/pages/ContactForm'
import CRM from '@/pages/CRM'
import Chat from '@/pages/Chat'
import CashFlow from '@/pages/CashFlow'
import Tasks from '@/pages/Tasks'
import Settings from '@/pages/Settings'
import Contracts from '@/pages/Contracts'

function ErrorBoundary({ children }: { children: ReactNode }) {
  // Última linha de defesa: um erro de runtime nunca deve deixar tela branca.
  return (
    <Boundary
      fallback={
        <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-lg font-semibold">Algo deu errado</p>
          <p className="text-sm text-muted-foreground">
            Ocorreu um erro inesperado. Recarregue a página para tentar novamente.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Recarregar
          </button>
        </div>
      }
    >
      {children}
    </Boundary>
  )
}

class Boundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    return this.state.error ? this.props.fallback : this.props.children
  }
}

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

function AppShell() {
  // Aplica tema/acento salvo antes da primeira pintura das rotas.
  useAppearanceBoot()
  return <RoutesInner />
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  )
}

function RoutesInner() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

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
      {/* A gestão de pipelines virou modal sobre /crm (?pipelines=1). */}
      <Route path="/crm/pipelines" element={<Navigate to="/crm?pipelines=1" replace />} />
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
        path="/contratos"
        element={
          <RequireAuth>
            <Contracts />
          </RequireAuth>
        }
      />
      <Route
        path="/tarefas"
        element={
          <RequireAuth>
            <Tasks />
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
