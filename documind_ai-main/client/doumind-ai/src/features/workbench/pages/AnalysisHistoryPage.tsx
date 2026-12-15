import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnalysisResults } from '../../../components/analysis/AnalysisResults'
import { AnalysisTable } from '../../../components/dashboard/AnalysisTable'
import { getAnalysis, getAnalysisHistory } from '../../../services/api'
import type { AnalysisHistoryResult } from '../../../types/analysis'
import type { AnalysisResultsData } from '../../../types/analysisResults'

interface AnalysisResultState {
  analysisId: string
  results: AnalysisResultsData | null
  isLoading: boolean
  error: string | null
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

export function AnalysisHistoryPage() {
  const navigate = useNavigate()
  const { analysisId } = useParams<{ analysisId: string }>()
  const [history, setHistory] = useState<AnalysisHistoryResult | null>(null)
  const [isHistoryLoading, setIsHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [historyReloadKey, setHistoryReloadKey] = useState(0)
  const [historyPage, setHistoryPage] = useState(1)
  const [resultState, setResultState] = useState<AnalysisResultState | null>(null)
  const [resultsRetryKey, setResultsRetryKey] = useState(0)
  const currentResult = resultState?.analysisId === analysisId ? resultState : null

  useEffect(() => {
    let isActive = true
    getAnalysisHistory(historyPage)
      .then((nextHistory) => {
        if (isActive) setHistory(nextHistory)
      })
      .catch((error: unknown) => {
        if (isActive) setHistoryError(getErrorMessage(error, 'Could not load analysis history.'))
      })
      .finally(() => {
        if (isActive) setIsHistoryLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [historyPage, historyReloadKey])

  useEffect(() => {
    if (!analysisId) return

    let isActive = true
    getAnalysis(analysisId)
      .then((analysis) => {
        if (isActive) {
          setResultState({
            analysisId,
            results: analysis.results,
            isLoading: false,
            error: null,
          })
        }
      })
      .catch((error: unknown) => {
        if (isActive) {
          setResultState({
            analysisId,
            results: null,
            isLoading: false,
            error: getErrorMessage(error, 'Could not load analysis results.'),
          })
        }
      })

    return () => {
      isActive = false
    }
  }, [analysisId, resultsRetryKey])

  function retryHistory() {
    setIsHistoryLoading(true)
    setHistoryError(null)
    setHistoryReloadKey((key) => key + 1)
  }

  function changeHistoryPage(page: number) {
    setIsHistoryLoading(true)
    setHistoryError(null)
    setHistoryPage(page)
  }

  function retryResults() {
    if (!analysisId) return

    setResultState({
      analysisId,
      results: null,
      isLoading: true,
      error: null,
    })
    setResultsRetryKey((key) => key + 1)
  }

  return (
    <>
      <header className="mb-6">
        <p className="mb-2 text-[10px] font-semibold text-slate-400">Workspace / Analysis History</p>
        <h1 className="font-[Manrope] text-[25px] font-extrabold tracking-[-0.8px] text-slate-900">
          Analysis History
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          Browse previous analyses and reopen their structured results.
        </p>
      </header>

      <div className="space-y-6">
        <AnalysisTable
          analyses={history?.analyses ?? []}
          isLoading={isHistoryLoading}
          error={historyError}
          onRetry={retryHistory}
          onView={(id) => navigate(`/analysis-history/${encodeURIComponent(id)}`)}
        />
        {history && history.pagination.total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
            <p>
              Showing {(history.pagination.page - 1) * history.pagination.limit + 1}–
              {Math.min(
                history.pagination.page * history.pagination.limit,
                history.pagination.total,
              )}{' '}
              of {history.pagination.total} analyses
            </p>
            <div className="flex items-center gap-2">
              <button
                className="rounded-md border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                type="button"
                disabled={isHistoryLoading || history.pagination.page <= 1}
                onClick={() => changeHistoryPage(history.pagination.page - 1)}
              >
                Previous
              </button>
              <span>
                Page {history.pagination.page} of {history.pagination.totalPages}
              </span>
              <button
                className="rounded-md border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                type="button"
                disabled={
                  isHistoryLoading ||
                  history.pagination.page >= history.pagination.totalPages
                }
                onClick={() => changeHistoryPage(history.pagination.page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
        {analysisId && (
          <AnalysisResults
            results={currentResult?.results ?? null}
            isLoading={!currentResult || currentResult.isLoading}
            error={currentResult?.error ?? null}
            onRetry={retryResults}
          />
        )}
      </div>
    </>
  )
}
