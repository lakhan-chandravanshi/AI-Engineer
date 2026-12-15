import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, Navigate } from 'react-router-dom'
import { BarChart3, LoaderCircle, LockKeyhole } from 'lucide-react'
import { useAuth } from './AuthContext'

interface LoginLocationState {
  from?: {
    pathname?: string
  }
  logoutError?: string
}

export function LoginPage() {
  const { session, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const locationState = location.state as LoginLocationState | null
  const [error, setError] = useState<string | null>(locationState?.logoutError ?? null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const returnPath =
    locationState?.from?.pathname ?? '/'

  if (session) return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      await login({ email: email.trim(), password })
      navigate(returnPath, { replace: true })
    } catch (requestError: unknown) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Sign in failed. Check your credentials and try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fffaf5] px-4 py-10">
      <section className="w-full max-w-[420px] rounded-2xl border border-slate-200 bg-white p-7 shadow-lg shadow-slate-200/50 sm:p-9">
        <div className="mb-8 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-orange-600 text-white shadow-sm shadow-orange-200">
            <BarChart3 size={20} />
          </span>
          <span className="font-[Manrope] text-[13px] font-bold leading-tight text-slate-900">
            Multi-Document
            <span className="mt-0.5 block text-[11px] font-medium text-slate-500">
              Intelligence Workbench
            </span>
          </span>
        </div>

        <div className="mb-6">
          <h1 className="font-[Manrope] text-xl font-extrabold tracking-[-0.5px] text-slate-900">
            Sign in
          </h1>
          <p className="mt-1.5 text-xs text-slate-500">
            Sign in with the email address and password you registered.
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Email address
            </label>
            <input
              id="login-email"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-orange-300 focus:ring-4 focus:ring-orange-50"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
              required
              disabled={isSubmitting}
            />
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Password
            </label>
            <div className="relative">
              <LockKeyhole size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="login-password"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-orange-300 focus:ring-4 focus:ring-orange-50"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                disabled={isSubmitting}
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700" role="alert">
              {error}
            </p>
          )}

          <button
            className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 text-xs font-semibold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting && <LoaderCircle size={15} className="animate-spin" />}
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          New to the workbench?{' '}
          <Link
            to="/register"
            className="font-semibold text-orange-700 hover:text-orange-800"
          >
            Create an account
          </Link>
        </p>
        <p className="mt-4 text-center text-[10px] leading-5 text-slate-400">
          Your authenticated session is stored in this browser tab.
        </p>
      </section>
    </main>
  )
}
