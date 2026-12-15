import { NavLink, Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

const mobileNavigation = [
  { label: 'Dashboard', to: '/' },
  { label: 'New Analysis', to: '/new-analysis' },
  { label: 'Analysis History', to: '/analysis-history' },
  { label: 'Settings', to: '/settings' },
]

export function WorkbenchLayout() {
  return (
    <div className="flex min-h-screen bg-[#fffaf5]">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <TopBar />
        <nav
          aria-label="Mobile navigation"
          className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-5 py-2.5 md:hidden"
        >
          {mobileNavigation.map(({ label, to }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `shrink-0 rounded-lg px-3 py-2 text-[11px] font-medium ${
                  isActive
                    ? 'bg-orange-50 text-orange-700'
                    : 'text-slate-500 hover:bg-slate-50'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <main className="mx-auto max-w-[1320px] px-8 py-9 max-lg:px-6 max-sm:px-4 max-sm:py-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
