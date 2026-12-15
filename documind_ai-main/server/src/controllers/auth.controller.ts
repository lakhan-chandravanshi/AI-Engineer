import type { RequestHandler } from "express"
import { AuthService } from "../services/auth/auth.service.js"
import type { AuthResponse } from "../types/auth.js"
import type { ApiResponse } from "../types/api.js"
import type {
  LoginRequest,
  RegisterRequest,
} from "../validation/auth.validation.js"
import { getAuthenticatedUser } from "../middleware/authentication.js"

const authService = new AuthService()

export const register: RequestHandler<
  Record<string, string>,
  ApiResponse<AuthResponse>,
  RegisterRequest
> = async (req, res, next) => {
  try {
    const result = await authService.register(req.body)
    res.status(201).json({ success: true, data: result })
  } catch (error) {
    next(error)
  }
}

export const login: RequestHandler<
  Record<string, string>,
  ApiResponse<AuthResponse>,
  LoginRequest
> = async (req, res, next) => {
  try {
    const result = await authService.login(req.body)
    res.status(200).json({ success: true, data: result })
  } catch (error) {
    next(error)
  }
}

export const logout: RequestHandler = async (req, res, next) => {
  try {
    const { sessionId } = getAuthenticatedUser(req)
    await authService.logout(sessionId)
    res.status(200).json({ success: true, data: { message: "Logged out" } })
  } catch (error) {
    next(error)
  }
}
