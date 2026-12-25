import { createContext, useContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { TipoAviso } from '../components/Aviso'

export interface AuthState {
  session: Session | null
  user: User | null
  loading: boolean
  showToast: (mensaje: string, tipo?: TipoAviso) => void
  cerrandoSesion: boolean
  cerrarSesion: () => Promise<void>
}

export const AuthContext = createContext<AuthState>({
  session: null,
  user: null,
  loading: true,
  showToast: () => {},
  cerrandoSesion: false,
  cerrarSesion: async () => {},
})

export function useAuth() {
  return useContext(AuthContext)
}
