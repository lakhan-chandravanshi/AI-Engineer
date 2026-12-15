import { createContext, useContext } from 'react'
import type {
  AuthSession,
  LoginRequest,
  RegistrationRequest,
} from '../../types/auth'

export interface AuthContextValue {
  session: AuthSession | null
  login: (request: LoginRequest) => Promise<void>
  register: (request: RegistrationRequest) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
