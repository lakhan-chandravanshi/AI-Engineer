import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Files } from 'lucide-react'
import { AnalysisInstruction } from '../../../components/analysis/AnalysisInstruction'
import { AnalysisResults } from '../../../components/analysis/AnalysisResults'
import { MultipleDocumentUpload } from '../../../components/documents/MultipleDocumentUpload'
import { createAnalysis, getAnalysis, uploadDocuments } from '../../../services/api'
import type { AnalysisResultsData } from '../../../types/analysisResults'
import { useWorkbench } from '../WorkbenchContext'

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

export function NewAnalysisPage() {
  const { uploadedDocuments, addUploadedDocuments } = useWorkbench()
  const readyDocuments = uploadedDocuments.filter(
    (document) => document.extractionStatus === 'COMPLETED',
  )
  const failedDocuments = uploadedDocuments.filter(
    (document) => document.extractionStatus === 'FAILED',
  )
  const processingDocuments = uploadedDocuments.filter(
    (document) => document.extractionStatus === 'PENDING' || document.extractionStatus === 'PROCESSING',
  )
  const [results, setResults] = useState<AnalysisResultsData | null>(null)
  const [analysisId, setAnalysisId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasSubmitted, setHasSubmitted] = useState(false)

  async function handleUpload(files: File[], onProgress: (progress: number) => void) {
    const uploaded = await uploadDocuments(files, onProgress)
    addUploadedDocuments(uploaded)
  }

  async function handleAnalyze(instruction: string) {
    setHasSubmitted(true)
    setIsLoading(true)
    setError(null)
    setResults(null)
    setAnalysisId(null)

    try {
      const analysis = await createAnalysis({
        documentIds: readyDocuments.map((document) => document.id),
        instruction,
      })
      setAnalysisId(analysis.id)
      setResults(analysis.results)
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, 'Could not start the analysis.'))
    } finally {
      setIsLoading(false)
    }
  }

  async function retryResults() {
    if (!analysisId) return

    setIsLoading(true)
    setError(null)
    try {
      const analysis = await getAnalysis(analysisId)
      setResults(analysis.results)
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, 'Could not load analysis results.'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <header className="mb-6">
        <p className="mb-2 text-[10px] font-semibold text-slate-400">Workspace / New Analysis</p>
        <h1 className="font-[Manrope] text-[25px] font-extrabold tracking-[-0.8px] text-slate-900">
          New Analysis
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          Upload documents, describe what you want to learn, and review the results.
        </p>
      </header>

      <div className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-orange-100 bg-orange-50/70 px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-orange-800">
          <Files size={16} />
          <span>
            {readyDocuments.length} ready of {uploadedDocuments.length} uploaded{' '}
            {uploadedDocuments.length === 1 ? 'document' : 'documents'}
          </span>
        </div>
        <Link
          to="/analysis-history"
          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-orange-700 hover:text-orange-900"
        >
          History <ArrowRight size={13} />
        </Link>
      </div>

      {processingDocuments.length > 0 && (
        <p className="mb-4 rounded-lg border border-orange-100 bg-orange-50/70 px-4 py-3 text-xs text-orange-800" role="status">
          {processingDocuments.length} {processingDocuments.length === 1 ? 'document is' : 'documents are'} still being processed and cannot be analyzed yet.
        </p>
      )}
      {failedDocuments.length > 0 && (
        <div className="mb-4 rounded-lg border border-rose-100 bg-rose-50/70 px-4 py-3 text-xs text-rose-800" role="alert">
          <p className="font-semibold">
            Text extraction failed for {failedDocuments.length}{' '}
            {failedDocuments.length === 1 ? 'document' : 'documents'}:
          </p>
          <ul className="mt-1 list-inside list-disc">
            {failedDocuments.map((document) => (
              <li key={document.id}>
                {document.name}
                {document.extractionError ? ` — ${document.extractionError}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      <MultipleDocumentUpload onUpload={handleUpload} />
      <AnalysisInstruction
        uploadedDocumentCount={readyDocuments.length}
        onAnalyze={handleAnalyze}
      />

      {hasSubmitted && (
        <AnalysisResults
          results={results}
          isLoading={isLoading}
          error={error}
          onRetry={analysisId ? retryResults : undefined}
        />
      )}
    </>
  )
}
