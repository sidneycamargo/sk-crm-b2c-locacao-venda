import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, useAuth } from '@/hooks/use-auth'
import { Layout } from './components/Layout'
import Index from './pages/Index'
import CRM from './pages/CRM'
import Contacts from './pages/Contacts'
import ContactForm from './pages/ContactForm'
import Chat from './pages/Chat'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'
import Login from './pages/Login'
import SignUp from './pages/SignUp'
import ForgotPassword from './pages/ForgotPassword'
import CashFlow from './pages/CashFlow'
import AccessDenied from './pages/AccessDenied'
import { usePermissions } from './hooks/use-permissions'
import { useAppearanceBoot } from './hooks/use-appearance'

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  return children
}

/**
 * Guarda de rota do Fluxo de Caixa: vendedor e instalador (qualquer role sem
 * a permissão) são redirecionados para a tela de acesso negado — a rota fica
 * inacessível mesmo digitando o endereço diretamente. A permissão também é
 * verificada no backend pelas regras da coleção cash_flow_entries.
 */
const CashFlowRouteGuard = ({ children }: { children: React.ReactNode }) => {
  const { canViewCashFlow, loading } = usePermissions()
  if (loading) return null
  if (!canViewCashFlow) return <AccessDenied />
  return children
}

const App = () => {
  useAppearanceBoot()
  return (
    <BrowserRouter>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Index />} />
              <Route path="/crm" element={<CRM />} />
              <Route path="/contatos" element={<Contacts />} />
              <Route path="/contatos/novo" element={<ContactForm />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/configuracoes" element={<Settings />} />
              <Route
                path="/fluxo-de-caixa"
                element={
                  <CashFlowRouteGuard>
                    <CashFlow />
                  </CashFlowRouteGuard>
                }
              />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </TooltipProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
