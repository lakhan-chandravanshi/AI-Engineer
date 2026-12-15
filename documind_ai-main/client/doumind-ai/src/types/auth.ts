export interface AuthUser {
  id: string
  name: string
  email: string
}

export interface AuthSession {
  accessToken: string
  expiresAt: string
  user: AuthUser
}

export type AuthResponse = AuthSession

export interface LoginRequest {
  email: string
  password: string
}

export interface RegistrationRequest {
  name: string
  email: string
  password: string
}
