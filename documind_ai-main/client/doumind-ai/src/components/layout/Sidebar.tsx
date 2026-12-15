import {
  BarChart3,
  Clock3,
  FilePlus2,
  LayoutDashboard,
  Settings,
  type LucideIcon,
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

interface NavigationItem {
  label: string
  to: string
  icon: LucideIcon
}

const navigationItems: NavigationItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'New Analysis', to: '/new-analysis', icon: FilePlus2 },
  { label: 'Analysis History', to: '/analysis-history', icon: Clock3 },
  { label: 'Settings', to: '/settings', icon: Settings },
]

export function Sidebar() {
  return (
    <aside className="hidden w-[252px] shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-6 md:flex">
      <Link to="/" className="mb-10 flex items-center gap-3 px-2" aria-label="Go to dashboard">
        <span className="flex size-10 items-center justify-center rounded-xl bg-orange-600 text-white shadow-sm shadow-orange-200">
          <BarChart3 size={20} strokeWidth={2.2} />
        </span>
        <span className="font-[Manrope] text-[14px] font-bold leading-tight text-slate-900">
          Multi-Document
          <span className="mt-0.5 block text-[11px] font-medium text-slate-500">Intelligence Workbench</span>
        </span>
      </Link>

      <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[1.4px] text-slate-400">
        Workspace
      </p>
      <nav aria-label="Main navigation" className="space-y-1">
        {navigationItems.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={label}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition ${
                isActive
                  ? 'bg-orange-50 text-orange-700'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`
            }
          >
            <Icon size={17} strokeWidth={1.8} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto rounded-xl border border-orange-100 bg-orange-50/70 p-4">
        <div className="mb-2 flex size-8 items-center justify-center rounded-lg bg-white text-orange-600 shadow-sm">
          <BarChart3 size={16} />
        </div>
        <p className="text-xs font-semibold text-slate-800">Analyze with confidence</p>
        <p className="mt-1 text-[10px] leading-4 text-slate-500">
          Bring your documents together and uncover useful insights.
        </p>
        <Link
          to="/new-analysis"
          className="mt-3 inline-flex text-[10px] font-semibold text-orange-700 hover:text-orange-900"
        >
          Start an analysis <span className="ml-1" aria-hidden="true">→</span>
        </Link>
      </div>
    </aside>
  )
}
