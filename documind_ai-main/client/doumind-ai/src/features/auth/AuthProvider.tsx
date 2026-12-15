import { useState, type ReactNode } from 'react'
import { clearAuthSession, getStoredAuthSession, saveAuthSession } from '../../services/api/authStorage'
import {
  login as loginWithApi,
  logout as logoutFromApi,
  register as registerWithApi,
} from '../../services/api/auth'
import type { LoginRequest, RegistrationRequest } from '../../types/auth'
import { AuthContext } from './AuthContext'
import type { AuthContextValue } from './AuthContext'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState(getStoredAuthSession)

  async function login(request: LoginRequest) {
    const nextSession = await loginWithApi(request)
    saveAuthSession(nextSession)
    setSession(nextSession)
  }

  async function register(request: RegistrationRequest) {
    const nextSession = await registerWithApi(request)
    saveAuthSession(nextSession)
    setSession(nextSession)
  }

  async function logout() {
    try {
      await logoutFromApi()
    } finally {
      clearAuthSession()
      setSession(null)
    }
  }

  const value: AuthContextValue = { session, login, register, logout }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
