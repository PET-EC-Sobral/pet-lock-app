import type { Session, User } from '@supabase/supabase-js'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import { supabase } from '@/services/supabase'

export interface AdminProfile {
  id: string
  name: string
  login: string
  email: string
  role: 'SUPER_ADMIN' | 'ADMIN'
  status: 'active' | 'inactive'
  created_at: string
  last_access?: string
}

interface AuthContextType {
  user: User | null
  session: Session | null
  adminProfile: AdminProfile | null
  isLoading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchAdminProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('administrators')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      console.error('Erro ao buscar perfil administrativo:', error)
      throw error
    }

    if (!data) {
      throw new Error('Perfil administrativo não encontrado.')
    }

    if (data.status === 'inactive') {
      throw new Error('Este perfil de administrador está desativado.')
    }

    setAdminProfile(data)

    // Atualiza o último acesso de forma assíncrona
    supabase
      .from('administrators')
      .update({ last_access: new Date().toISOString() })
      .eq('id', userId)
      .then(({ error: updateErr }) => {
        if (updateErr)
          console.error('Erro ao atualizar último acesso:', updateErr)
      })

    return data
  }, [])

  useEffect(() => {
    // Busca inicial de sessão
    supabase.auth
      .getSession()
      .then(async ({ data: { session: initialSession } }) => {
        setSession(initialSession)
        setUser(initialSession?.user ?? null)

        if (initialSession?.user) {
          try {
            await fetchAdminProfile(initialSession.user.id)
          } catch (err) {
            console.error(
              'Falha na inicialização do perfil administrativo:',
              err,
            )
            await supabase.auth.signOut()
            setSession(null)
            setUser(null)
            setAdminProfile(null)
          }
        }
        setIsLoading(false)
      })

    // Escuta mudanças no estado de autenticação
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, currentSession) => {
      setSession(currentSession)
      setUser(currentSession?.user ?? null)

      if (currentSession?.user) {
        try {
          await fetchAdminProfile(currentSession.user.id)
        } catch (err) {
          console.error('Falha ao obter perfil após mudança de estado:', err)
          await supabase.auth.signOut()
          setSession(null)
          setUser(null)
          setAdminProfile(null)
        }
      } else {
        setAdminProfile(null)
      }
      setIsLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [fetchAdminProfile])

  const signIn = async (email: string, password: string) => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        throw error
      }

      if (!data.user) {
        throw new Error('Erro inesperado na autenticação.')
      }

      // Garante a busca do perfil imediatamente no login
      await fetchAdminProfile(data.user.id)
    } catch (err) {
      await supabase.auth.signOut()
      setSession(null)
      setUser(null)
      setAdminProfile(null)
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  const signOut = async () => {
    setIsLoading(true)
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    } finally {
      setSession(null)
      setUser(null)
      setAdminProfile(null)
      setIsLoading(false)
    }
  }

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email)
    if (error) throw error
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        adminProfile,
        isLoading,
        signIn,
        signOut,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider')
  }
  return context
}
