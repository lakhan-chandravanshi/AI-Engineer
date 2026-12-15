import type { AuthSession } from '../../types/auth'

const authSessionKey = 'documind.auth.session'

function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) return false
  if (!('accessToken' in value) || !('expiresAt' in value) || !('user' in value)) {
    return false
  }
  if (
    typeof value.accessToken !== 'string' ||
    typeof value.expiresAt !== 'string' ||
    typeof value.user !== 'object' ||
    value.user === null
  ) {
    return false
  }

  return (
    Number.isFinite(Date.parse(value.expiresAt)) &&
    Date.parse(value.expiresAt) > Date.now() &&
    'id' in value.user &&
    typeof value.user.id === 'string' &&
    'name' in value.user &&
    typeof value.user.name === 'string' &&
    'email' in value.user &&
    typeof value.user.email === 'string'
  )
}

export function getStoredAuthSession(): AuthSession | null {
  const storedSession = sessionStorage.getItem(authSessionKey)
  if (!storedSession) return null

  try {
    const parsedSession: unknown = JSON.parse(storedSession)
    if (isAuthSession(parsedSession)) return parsedSession
  } catch {
    sessionStorage.removeItem(authSessionKey)
    return null
  }

  sessionStorage.removeItem(authSessionKey)
  return null
}

export function saveAuthSession(session: AuthSession): void {
  sessionStorage.setItem(authSessionKey, JSON.stringify(session))
}

export function clearAuthSession(): void {
  sessionStorage.removeItem(authSessionKey)
}
