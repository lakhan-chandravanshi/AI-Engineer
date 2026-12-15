import { LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/AuthContext'

export function TopBar() {
  const { session, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    void logout()
      .then(() => navigate('/login', { replace: true }))
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Server logout failed.'
        navigate('/login', {
          replace: true,
          state: {
            logoutError: `Signed out locally, but the server could not revoke the session: ${message}`,
          },
        })
      })
  }

  return (
    <header className="flex min-h-[76px] items-center justify-between border-b border-slate-200 bg-white px-8 max-sm:px-5">
      <div className="flex items-center gap-3">
        <div>
          <p className="font-[Manrope] text-sm font-bold text-slate-900">
            Multi-Document Intelligence Workbench
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Your document analysis workspace</p>
        </div>
      </div>
      <div className="ml-4 flex items-center gap-2">
        <div className="flex items-center gap-2.5 rounded-lg py-1.5 pl-2">
          <span className="flex size-8 items-center justify-center rounded-full bg-orange-100 text-[11px] font-bold uppercase text-orange-700">
            {session?.user.name.slice(0, 1) ?? 'U'}
          </span>
          <span className="hidden text-left sm:block">
            <span className="block text-xs font-semibold text-slate-700">{session?.user.name}</span>
            <span className="mt-0.5 block text-[10px] text-slate-400">{session?.user.email}</span>
          </span>
        </div>
        <button
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          type="button"
          onClick={handleLogout}
          aria-label="Log out"
        >
          <LogOut size={15} />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </div>
    </header>
  )
}
