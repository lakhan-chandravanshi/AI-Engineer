import { ArrowUpRight, FileText, LoaderCircle, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { AnalysisSummary } from '../../types/analysis'
import { AnalysisStatusBadge } from './AnalysisStatusBadge'

function formatCreatedAt(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date)
}

interface AnalysisTableProps {
  analyses: AnalysisSummary[]
  isLoading: boolean
  error: string | null
  onRetry: () => void
  onView: (analysisId: string) => void
  title?: string
  description?: string
  emptyMessage?: string
}

export function AnalysisTable({
  analyses,
  isLoading,
  error,
  onRetry,
  onView,
  title = 'Recent Analyses',
  description = 'A quick look at your latest document analyses',
  emptyMessage = 'No analyses have been created yet.',
}: AnalysisTableProps) {
  return (
    <section
      id="analysis-history"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-200/40"
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <h2 className="font-[Manrope] text-sm font-bold text-slate-800">{title}</h2>
          <p className="mt-1 text-[11px] text-slate-400">{description}</p>
        </div>
        <Link
          to="/analysis-history"
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-semibold text-orange-700 transition hover:bg-orange-50"
        >
          View history <ArrowUpRight size={13} />
        </Link>
      </div>

      {isLoading ? (
        <div className="flex min-h-40 items-center justify-center gap-2 text-xs text-slate-500" role="status">
          <LoaderCircle size={16} className="animate-spin text-orange-600" />
          Loading analysis history...
        </div>
      ) : error ? (
        <div className="flex min-h-40 flex-col items-center justify-center px-5 text-center" role="alert">
          <p className="text-xs font-medium text-rose-700">{error}</p>
          <button
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
            type="button"
            onClick={onRetry}
          >
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      ) : analyses.length === 0 ? (
        <p className="px-5 py-12 text-center text-xs text-slate-400">{emptyMessage}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-semibold uppercase tracking-[0.8px] text-slate-400">
                <th className="px-5 py-3 font-semibold sm:px-6">Analysis Name</th>
                <th className="px-4 py-3 font-semibold">Number of Documents</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Created Date</th>
                <th className="px-5 py-3 text-right font-semibold sm:px-6">View Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analyses.map((analysis) => (
                <tr key={analysis.id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-700">
                        <FileText size={17} strokeWidth={1.8} />
                      </span>
                      <span
                        className="line-clamp-2 text-xs font-semibold text-slate-700"
                        title={analysis.instruction}
                      >
                        {analysis.instruction}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-600">
                    {analysis.documentCount} {analysis.documentCount === 1 ? 'document' : 'documents'}
                  </td>
                  <td className="px-4 py-4">
                    <AnalysisStatusBadge status={analysis.status} />
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-500">
                    {formatCreatedAt(analysis.createdAt)}
                  </td>
                  <td className="px-5 py-4 text-right sm:px-6">
                    <button
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-semibold text-orange-700 transition hover:bg-orange-50"
                      type="button"
                      onClick={() => onView(analysis.id)}
                      aria-label={`View analysis: ${analysis.instruction}`}
                    >
                      View <ArrowUpRight size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
