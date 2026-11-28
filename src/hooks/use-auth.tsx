import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import pb from '@/lib/pocketbase/client'
import { AuthModel } from 'pocketbase'
import { getBackendProvider, getSupabaseClient } from '@/lib/data'
import {
  fetchCurrentProfile,
  signUpWithTenant as supabaseSignUpWithTenant,
} from '@/lib/data/supabase-auth'
import type { UserProfile } from '@/lib/data/types'
import { apiRequest, onUnauthorized, tokenStore } from '@/lib/api/client'

// No PocketBase o usuário é o AuthModel; no Supabase é o perfil de public.users
// mapeado para a mesma forma (id, email, name, tenant, role).
type AuthUser = (AuthModel & Partial<UserProfile>) | (UserProfile & Partial<AuthModel>)

interface AuthContextType {
  user: AuthUser | null
  signIn: (email: string, pass: string) => Promise<{ error: any }>
  signInWithOAuth: (provider: string) => Promise<{ error: any }>
  signUpWithTenant: (data: any) => Promise<{ error: any }>
  requestPasswordReset: (email: string) => Promise<{ error: any }>
  signOut: () => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const provider = getBackendProvider()
  const [user, setUser] = useState<AuthUser | null>(
    provider === 'pocketbase' ? (pb.authStore.record as AuthUser) : null,
  )
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (provider === 'pocketbase') {
      const unsubscribe = pb.authStore.onChange((_token, record) => {
        setUser(record as AuthUser)
      })
      setLoading(false)
      return () => {
        unsubscribe()
      }
    }

    if (provider === 'api') {
      // Backend próprio: JWT no localStorage; /api/auth/me devolve perfil + permissões.
      let alive = true
      if (tokenStore.get()) {
        apiRequest<AuthUser>('/api/auth/me')
          .then((u) => alive && setUser(u))
          .catch(() => alive && setUser(null))
          .finally(() => alive && setLoading(false))
      } else {
        setLoading(false)
      }
      const off = onUnauthorized(() => setUser(null))
      return () => {
        alive = false
        off()
      }
    }

    // Supabase: sessão persistida pelo SDK; o perfil vem de public.users.
    const client = getSupabaseClient()
    let active = true

    client.auth
      .getSession()
      .then(async ({ data: { session } }) => {
        if (!active) return
        setUser(session ? await fetchCurrentProfile(client) : null)
        setLoading(false)
      })
      .catch(() => {
        if (active) setLoading(false)
      })

    const { data: sub } = client.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return
      setUser(session ? await fetchCurrentProfile(client) : null)
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [provider])

  const signIn = async (email: string, pass: string) => {
    try {
      if (provider === 'api') {
        const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
          method: 'POST',
          body: { email, password: pass },
          auth: false,
        })
        tokenStore.set(res.token)
        setUser(res.user)
        return { error: null }
      }
      if (provider === 'supabase') {
        const client = getSupabaseClient()
        const { error } = await client.auth.signInWithPassword({ email, password: pass })
        return { error }
      }
      await pb.collection('users').authWithPassword(email, pass)
      return { error: null }
    } catch (error) {
      return { error }
    }
  }

  const signInWithOAuth = async (providerName: string) => {
    try {
      if (provider === 'api') {
        return { error: new Error('Login social não está disponível neste backend.') }
      }
      if (provider === 'supabase') {
        const client = getSupabaseClient()
        const { error } = await client.auth.signInWithOAuth({
          provider: providerName as any,
          options: { redirectTo: window.location.origin },
        })
        return { error }
      }
      await pb.collection('users').authWithOAuth2({ provider: providerName })
      return { error: null }
    } catch (error) {
      return { error }
    }
  }

  const signUpWithTenant = async (data: any) => {
    try {
      if (provider === 'api') {
        await apiRequest('/api/auth/register', { method: 'POST', body: data, auth: false })
        return await signIn(data.email, data.password)
      }
      if (provider === 'supabase') {
        const client = getSupabaseClient()
        const result = await supabaseSignUpWithTenant(client, data)
        if (result.error) return result
        return await signIn(data.email, data.password)
      }
      await pb.send('/backend/v1/register', {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' },
      })
      return await signIn(data.email, data.password)
    } catch (error) {
      return { error }
    }
  }

  const requestPasswordReset = async (email: string) => {
    try {
      if (provider === 'api') {
        await apiRequest('/api/auth/forgot-password', {
          method: 'POST',
          body: { email },
          auth: false,
        })
        return { error: null }
      }
      if (provider === 'supabase') {
        const client = getSupabaseClient()
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        })
        return { error }
      }
      await pb.collection('users').requestPasswordReset(email)
      return { error: null }
    } catch (error) {
      return { error }
    }
  }

  const signOut = () => {
    if (provider === 'api') {
      tokenStore.clear()
      setUser(null)
      return
    }
    if (provider === 'supabase') {
      void getSupabaseClient().auth.signOut()
      setUser(null)
      return
    }
    pb.authStore.clear()
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        signIn,
        signInWithOAuth,
        signUpWithTenant,
        requestPasswordReset,
        signOut,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
