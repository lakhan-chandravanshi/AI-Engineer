import type { AuthenticatedUserContext } from "./auth.js"

declare global {
  namespace Express {
    interface Request {
      auth?: AuthenticatedUserContext
    }
  }
}

export {}
