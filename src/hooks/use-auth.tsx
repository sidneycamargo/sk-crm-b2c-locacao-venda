import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import pb from '@/lib/pocketbase/client'
import { AuthModel } from 'pocketbase'

interface AuthContextType {
  user: AuthModel | null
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
  const [user, setUser] = useState<AuthModel | null>(pb.authStore.record)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = pb.authStore.onChange((_token, record) => {
      setUser(record)
    })
    setLoading(false)
    return () => {
      unsubscribe()
    }
  }, [])

  const signIn = async (email: string, pass: string) => {
    try {
      await pb.collection('users').authWithPassword(email, pass)
      return { error: null }
    } catch (error) {
      return { error }
    }
  }

  const signInWithOAuth = async (provider: string) => {
    try {
      await pb.collection('users').authWithOAuth2({ provider })
      return { error: null }
    } catch (error) {
      return { error }
    }
  }

  const signUpWithTenant = async (data: any) => {
    try {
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
      await pb.collection('users').requestPasswordReset(email)
      return { error: null }
    } catch (error) {
      return { error }
    }
  }

  const signOut = () => {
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
