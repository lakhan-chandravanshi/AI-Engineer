import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowUpRight, CheckCircle2, Clock3, FileStack } from 'lucide-react'
import { AnalysisTable } from '../../../components/dashboard/AnalysisTable'
import { StatisticCard } from '../../../components/dashboard/StatisticCard'
import {
  getAnalysisHistory,
  getDocumentCount,
  getPendingAnalyses,
} from '../../../services/api'
import type { AnalysisHistoryResult, AnalysisSummary } from '../../../types/analysis'

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not load analysis history.'
}

export function DashboardPage() {
  const navigate = useNavigate()
  const [analyses, setAnalyses] = useState<AnalysisSummary[]>([])
  const [documentCount, setDocumentCount] = useState(0)
  const [isDocumentCountLoading, setIsDocumentCountLoading] = useState(true)
  const [documentCountError, setDocumentCountError] = useState<string | null>(null)
  const [documentCountReloadKey, setDocumentCountReloadKey] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [pendingHistory, setPendingHistory] = useState<AnalysisHistoryResult | null>(null)
  const [isPendingLoading, setIsPendingLoading] = useState(true)
  const [pendingError, setPendingError] = useState<string | null>(null)
  const [pendingReloadKey, setPendingReloadKey] = useState(0)
  const completedAnalyses = analyses.filter((analysis) => analysis.status === 'Completed').length

  useEffect(() => {
    let isActive = true
    getAnalysisHistory(1, 100)
      .then((history) => {
        if (isActive) setAnalyses(history.analyses)
      })
      .catch((requestError: unknown) => {
        if (isActive) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })
    return () => {
      isActive = false
    }
  }, [reloadKey])

  useEffect(() => {
    let isActive = true
    getPendingAnalyses(1, 5)
      .then((history) => {
        if (isActive) {
          setPendingHistory(history)
          setPendingError(null)
        }
      })
      .catch((requestError: unknown) => {
        if (isActive) setPendingError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (isActive) setIsPendingLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [pendingReloadKey])

  useEffect(() => {
    let isActive = true
    getDocumentCount()
      .then((count) => {
        if (isActive) {
          setDocumentCount(count)
          setDocumentCountError(null)
        }
      })
      .catch((requestError: unknown) => {
        if (isActive) setDocumentCountError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (isActive) setIsDocumentCountLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [documentCountReloadKey])

  function retryHistory() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function retryDocumentCount() {
    setIsDocumentCountLoading(true)
    setDocumentCountError(null)
    setDocumentCountReloadKey((key) => key + 1)
  }

  function retryPendingAnalyses() {
    setIsPendingLoading(true)
    setPendingError(null)
    setPendingReloadKey((key) => key + 1)
  }

  return (
    <>
      <section className="mb-8 flex items-end justify-between gap-5 max-sm:flex-col max-sm:items-start">
        <div>
          <div className="mb-3 text-[10px] font-semibold text-slate-400">Workspace / Dashboard</div>
          <p className="mb-1.5 text-xs font-medium text-orange-700">Your document intelligence workspace</p>
          <h1 className="font-[Manrope] text-[26px] font-extrabold tracking-[-1px] text-slate-900 max-sm:text-[23px]">
            Welcome back, Jordan
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            Keep track of your documents and the insights you’ve uncovered.
          </p>
        </div>
        <Link
          to="/new-analysis"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-orange-600 px-4 text-xs font-semibold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-700"
        >
          Start new analysis
          <ArrowUpRight size={14} className="text-orange-200" />
        </Link>
      </section>

      <section aria-label="Analysis statistics" className="mb-8 grid grid-cols-3 gap-4 max-md:grid-cols-1">
        <StatisticCard
          label="Total Documents"
          value={isDocumentCountLoading ? '…' : documentCountError ? '—' : documentCount.toLocaleString()}
          description="Stored in the backend"
          icon={FileStack}
          iconColor="text-orange-700"
          iconBackground="bg-orange-50"
        />
        <StatisticCard
          label="Completed Analyses"
          value={isLoading ? '…' : completedAnalyses.toLocaleString()}
          description="Completed among the latest 100 analyses"
          icon={CheckCircle2}
          iconColor="text-orange-600"
          iconBackground="bg-orange-50"
        />
        <StatisticCard
          label="Pending Analyses"
          value={
            isPendingLoading
              ? '…'
              : pendingError
                ? '—'
                : (pendingHistory?.pagination.total ?? 0).toLocaleString()
          }
          description="Pending or in progress across your account"
          icon={Clock3}
          iconColor="text-orange-800"
          iconBackground="bg-orange-50"
        />
      </section>
      {documentCountError && (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-rose-700" role="alert">
          <span>Could not load the document total: {documentCountError}</span>
          <button
            className="font-semibold underline underline-offset-2"
            type="button"
            onClick={retryDocumentCount}
          >
            Retry
          </button>
        </div>
      )}

      <div className="space-y-2">
        <AnalysisTable
          analyses={analyses.slice(0, 5)}
          isLoading={isLoading}
          error={error}
          onRetry={retryHistory}
          onView={(analysisId) => navigate(`/analysis-history/${encodeURIComponent(analysisId)}`)}
        />
        <AnalysisTable
          title="Pending Analyses"
          description="Analyses waiting to run or currently processing"
          emptyMessage="No pending or in-progress analyses."
          analyses={pendingHistory?.analyses ?? []}
          isLoading={isPendingLoading}
          error={pendingError}
          onRetry={retryPendingAnalyses}
          onView={(analysisId) => navigate(`/analysis-history/${encodeURIComponent(analysisId)}`)}
        />
        <Link
          to="/analysis-history"
          className="inline-flex px-1 py-2 text-[11px] font-semibold text-orange-700 hover:text-orange-900"
        >
          View all analysis history <ArrowUpRight size={13} className="ml-1" />
        </Link>
      </div>
    </>
  )
}
