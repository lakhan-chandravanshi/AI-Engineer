import type { Request, RequestHandler } from "express"
import { prisma } from "../config/database.js"
import { AuthError } from "../errors/auth-error.js"
import { hashSessionToken } from "../services/auth/auth.service.js"
import type { AuthenticatedUserContext } from "../types/auth.js"

const unauthorized = (message: string): RequestHandler => (_req, res) => {
  res.status(401).json({
    success: false,
    error: { message },
  })
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  const authorization = req.get("authorization")
  const match = authorization?.match(/^Bearer ([A-Za-z0-9_-]+)$/)
  const token = match?.[1]

  if (!token || token.length > 512) {
    unauthorized("Authentication required")(req, res, next)
    return
  }

  const session = await prisma.authSession.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      revokedAt: true,
      user: {
        select: { name: true, email: true },
      },
    },
  })

  if (!session || session.revokedAt || session.expiresAt <= new Date()) {
    unauthorized("Invalid or expired session")(req, res, next)
    return
  }

  req.auth = {
    userId: session.userId,
    sessionId: session.id,
    name: session.user.name,
    email: session.user.email,
  }
  next()
}

export function getAuthenticatedUser(
  request: Request,
): AuthenticatedUserContext {
  if (!request.auth) {
    throw new AuthError("Authentication required", 401)
  }
  return request.auth
}
