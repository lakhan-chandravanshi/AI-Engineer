export interface AuthenticatedUserContext {
  userId: string
  sessionId: string
  name: string
  email: string
}

export interface AuthUserResponse {
  id: string
  name: string
  email: string
}

export interface AuthResponse {
  accessToken: string
  expiresAt: string
  user: AuthUserResponse
}
