import type { LucideIcon } from 'lucide-react'

interface StatisticCardProps {
  label: string
  value: string
  description: string
  icon: LucideIcon
  iconColor: string
  iconBackground: string
}

export function StatisticCard({
  label,
  value,
  description,
  icon: Icon,
  iconColor,
  iconBackground,
}: StatisticCardProps) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-3 font-[Manrope] text-[28px] font-bold leading-none tracking-[-1px] text-slate-900">
            {value}
          </p>
        </div>
        <span className={`flex size-10 items-center justify-center rounded-xl ${iconBackground} ${iconColor}`}>
          <Icon size={19} strokeWidth={1.9} />
        </span>
      </div>
      <p className="mt-4 border-t border-slate-100 pt-3 text-[10px] text-slate-400">{description}</p>
    </article>
  )
}
