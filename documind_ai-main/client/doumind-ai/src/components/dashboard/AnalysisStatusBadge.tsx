import type { AnalysisStatus } from '../../types/analysis'

interface AnalysisStatusBadgeProps {
  status: AnalysisStatus
}

const statusStyles: Record<AnalysisStatus, string> = {
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10',
  Pending: 'bg-orange-50 text-orange-700 ring-orange-600/10',
  'In progress': 'bg-orange-50 text-orange-700 ring-orange-600/10',
  Failed: 'bg-rose-50 text-rose-700 ring-rose-600/10',
}

export function AnalysisStatusBadge({ status }: AnalysisStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset ${statusStyles[status]}`}
    >
      <span
        className={`size-1.5 rounded-full ${
          status === 'Completed'
            ? 'bg-emerald-500'
            : status === 'Pending'
              ? 'bg-orange-500'
              : status === 'In progress'
                ? 'bg-orange-500'
                : 'bg-rose-500'
        }`}
      />
      {status}
    </span>
  )
}
