import { Router } from "express"
import { login, logout, register } from "../controllers/auth.controller.js"
import { requireAuth } from "../middleware/authentication.js"
import { validateRequest } from "../middleware/validate-request.js"
import { loginSchema, registerSchema } from "../validation/auth.validation.js"

const authRouter = Router()

authRouter.post("/register", validateRequest(registerSchema), register)
authRouter.post("/login", validateRequest(loginSchema), login)
authRouter.post("/logout", requireAuth, logout)

export { authRouter }
