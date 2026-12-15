import { createHash, randomBytes } from "node:crypto"
import { Prisma, type Prisma as PrismaTypes } from "@prisma/client"
import { prisma } from "../../config/database.js"
import { AuthError } from "../../errors/auth-error.js"
import type { AuthResponse, AuthUserResponse } from "../../types/auth.js"
import type { LoginRequest, RegisterRequest } from "../../validation/auth.validation.js"
import { hashPassword, verifyPassword } from "./password.js"

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
} satisfies Prisma.UserSelect

type AuthSessionClient = Pick<PrismaTypes.TransactionClient, "authSession">

export const hashSessionToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex")

async function createSession(
  client: AuthSessionClient,
  user: AuthUserResponse,
): Promise<AuthResponse> {
  const accessToken = randomBytes(32).toString("base64url")
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS)

  await client.authSession.create({
    data: {
      userId: user.id,
      tokenHash: hashSessionToken(accessToken),
      expiresAt,
    },
  })

  return { accessToken, expiresAt: expiresAt.toISOString(), user }
}

export class AuthService {
  async register(request: RegisterRequest): Promise<AuthResponse> {
    const passwordHash = await hashPassword(request.password)

    try {
      return await prisma.$transaction(async (transaction) => {
        const user = await transaction.user.create({
          data: {
            name: request.name,
            email: request.email,
            passwordHash,
          },
          select: publicUserSelect,
        })

        return createSession(transaction, user)
      })
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new AuthError("An account with this email already exists", 409)
      }
      throw error
    }
  }

  async login(request: LoginRequest): Promise<AuthResponse> {
    const user = await prisma.user.findUnique({
      where: { email: request.email },
      select: {
        ...publicUserSelect,
        passwordHash: true,
      },
    })

    if (!user || !(await verifyPassword(request.password, user.passwordHash))) {
      throw new AuthError("Invalid email or password", 401)
    }

    const { passwordHash: _passwordHash, ...publicUser } = user
    return createSession(prisma, publicUser)
  }

  async logout(sessionId: string): Promise<void> {
    await prisma.authSession.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    })
  }
}
