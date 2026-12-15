import { useState, type ReactNode } from 'react'
import { AlertCircle, Check, Clipboard, LoaderCircle, RefreshCw } from 'lucide-react'
import type {
  AnalysisFinding,
  AnalysisResultsData,
  AnalysisSource,
  KeyInformationItem,
} from '../../types/analysisResults'

export interface AnalysisResultsProps {
  results: AnalysisResultsData | null
  isLoading: boolean
  error?: string | null
  onRetry?: () => void
}

interface ResultsSectionProps {
  title: string
  children: ReactNode
}

interface FindingCardProps {
  finding: AnalysisFinding
  showSeverity?: boolean
}

interface FindingListProps {
  findings: AnalysisFinding[]
  emptyMessage: string
  showSeverity?: boolean
}

const severityStyles: Record<AnalysisFinding['severity'], string> = {
  low: 'bg-slate-100 text-slate-700 ring-slate-500/10',
  medium: 'bg-orange-50 text-orange-700 ring-orange-600/10',
  high: 'bg-rose-50 text-rose-700 ring-rose-600/10',
}

function ResultsSection({ title, children }: ResultsSectionProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-200/30">
      <h2 className="border-b border-slate-100 px-5 py-4 font-[Manrope] text-sm font-bold text-slate-800 sm:px-6">
        {title}
      </h2>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  )
}

function SourceDetails({ source }: { source: AnalysisSource }) {
  return (
    <li className="rounded-md bg-slate-50 px-3 py-2">
      <p className="text-[11px] font-semibold text-slate-700">{source.documentName}</p>
      <p className="mt-1 text-[11px] text-slate-600">
        Extracted value: <span className="font-medium">{source.extractedValue}</span>
      </p>
      <p className="mt-1 whitespace-pre-wrap text-[11px] leading-5 text-slate-500">
        {source.sourceExcerpt}
      </p>
    </li>
  )
}

function FindingCard({ finding, showSeverity = false }: FindingCardProps) {
  return (
    <article className="rounded-lg border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-xs font-semibold leading-5 text-slate-800">{finding.title}</h3>
        {showSeverity && (
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ring-1 ring-inset ${severityStyles[finding.severity]}`}
          >
            {finding.severity}
          </span>
        )}
      </div>
      <p className="mt-1.5 whitespace-pre-wrap text-xs leading-5 text-slate-600">
        {finding.description}
      </p>
      {(finding.confidence !== undefined || finding.status) && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500">
          {finding.confidence !== undefined && (
            <span>
              Confidence: <span className="font-medium text-slate-700">{finding.confidence}</span>
            </span>
          )}
          {finding.status && (
            <span>
              Status: <span className="font-medium text-slate-700">{finding.status}</span>
            </span>
          )}
        </div>
      )}
      {finding.sources.length > 0 && (
        <ul className="mt-3 space-y-2 border-t border-slate-100 pt-3" aria-label="Source documents">
          {finding.sources.map((source, index) => (
            <SourceDetails key={`${source.documentId}-${index}`} source={source} />
          ))}
        </ul>
      )}
    </article>
  )
}

function FindingList({ findings, emptyMessage, showSeverity = false }: FindingListProps) {
  if (findings.length === 0) {
    return <p className="text-xs text-slate-400">{emptyMessage}</p>
  }

  return (
    <div className="space-y-3">
      {findings.map((finding, index) => (
        <FindingCard
          key={`${finding.title}-${index}`}
          finding={finding}
          showSeverity={showSeverity}
        />
      ))}
    </div>
  )
}

function KeyInformationCard({ item }: { item: KeyInformationItem }) {
  return (
    <article className="rounded-lg border border-slate-200 p-4">
      <h3 className="text-xs font-semibold leading-5 text-slate-800">{item.text}</h3>
      <p className="mt-2 text-[11px] font-medium text-slate-600">{item.documentName}</p>
      <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-500">
        {item.sourceExcerpt}
      </p>
    </article>
  )
}

function hasContent(results: AnalysisResultsData): boolean {
  return Boolean(
    results.summary.trim() ||
      results.findings.length ||
      results.missingInformation.length ||
      results.keyInformation.length,
  )
}

function getComparisonRows(results: AnalysisResultsData) {
  return results.findings.flatMap((finding) =>
    finding.sources.map((source) => ({ finding, source })),
  )
}

function createCopyText(results: AnalysisResultsData): string {
  const sections: string[] = []

  if (results.summary.trim()) {
    sections.push(`Executive Summary\n${results.summary}`)
  }

  const comparisonRows = getComparisonRows(results)
  if (comparisonRows.length > 0) {
    sections.push(
      [
        'Document Comparison',
        'Finding\tCategory\tDocument\tExtracted value\tSource excerpt',
        ...comparisonRows.map(({ finding, source }) =>
          [
            finding.title,
            finding.category,
            source.documentName,
            source.extractedValue,
            source.sourceExcerpt,
          ].join('\t'),
        ),
      ].join('\n'),
    )
  }

  const discrepancies = results.findings.filter(
    (finding) => finding.category === 'discrepancy',
  )
  if (discrepancies.length > 0) {
    sections.push(
      `Identified Discrepancies\n${discrepancies
        .map((finding) => {
          const sources = finding.sources.map((source) =>
            [
              `Source: ${source.documentName}`,
              `Extracted value: ${source.extractedValue}`,
              `Source excerpt: ${source.sourceExcerpt}`,
            ].join('\n'),
          )
          return [
            finding.title,
            finding.description,
            `Severity: ${finding.severity}`,
            ...sources,
          ].join('\n')
        })
        .join('\n\n')}`,
    )
  }

  if (results.missingInformation.length > 0) {
    sections.push(
      `Missing Information\n${results.missingInformation
        .map(({ item }) => item)
        .join('\n')}`,
    )
  }

  if (results.keyInformation.length > 0) {
    sections.push(
      `Key Information Extracted\n${results.keyInformation
        .map(({ text, documentName, sourceExcerpt }) =>
          [text, `Source: ${documentName}`, `Source excerpt: ${sourceExcerpt}`].join('\n'),
        )
        .join('\n\n')}`,
    )
  }

  return sections.join('\n\n')
}

export function AnalysisResults({
  results,
  isLoading,
  error,
  onRetry,
}: AnalysisResultsProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle')
  const [copyError, setCopyError] = useState<string | null>(null)

  async function handleCopy() {
    if (!results) return
    setCopyState('idle')
    setCopyError(null)

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard access is unavailable in this browser.')
      }
      await navigator.clipboard.writeText(createCopyText(results))
      setCopyState('copied')
    } catch (error: unknown) {
      setCopyError(
        error instanceof Error
          ? error.message
          : 'Clipboard copy failed. Check clipboard permissions and try again.',
      )
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-56 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm shadow-slate-200/30">
        <LoaderCircle size={24} className="animate-spin text-orange-600" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-slate-700">Preparing analysis results</p>
        <p className="mt-1 text-xs text-slate-400">This may take a few moments.</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-6 text-center">
        <AlertCircle size={22} className="mx-auto text-rose-600" aria-hidden="true" />
        <h2 className="mt-3 text-sm font-semibold text-rose-800">Could not load analysis results</h2>
        <p className="mt-1 text-xs text-rose-700">{error}</p>
        {onRetry && (
          <button
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
            type="button"
            onClick={onRetry}
          >
            <RefreshCw size={13} />
            Try again
          </button>
        )}
      </div>
    )
  }

  if (!results || !hasContent(results)) {
    return (
      <div className="flex min-h-56 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="text-sm font-semibold text-slate-700">No analysis results yet</p>
        <p className="mt-1 max-w-sm text-xs leading-5 text-slate-400">
          Results will appear here after the API returns completed analysis data.
        </p>
      </div>
    )
  }

  const comparisonRows = getComparisonRows(results)
  const discrepancies = results.findings.filter(
    (finding) => finding.category === 'discrepancy',
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[Manrope] text-lg font-bold text-slate-900">Analysis Results</h1>
          <p className="mt-1 text-xs text-slate-500">Structured findings returned by the analysis API.</p>
        </div>
        <button
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-800 disabled:cursor-not-allowed disabled:opacity-50"
          type="button"
          onClick={handleCopy}
          disabled={!hasContent(results)}
        >
          {copyState === 'copied' ? <Check size={14} /> : <Clipboard size={14} />}
          {copyState === 'copied' ? 'Copied' : 'Copy results'}
        </button>
      </div>
      {copyError && (
        <p className="text-xs text-rose-600" role="alert">
          Could not copy results: {copyError}
        </p>
      )}

      <ResultsSection title="1. Executive Summary">
        {results.summary.trim() ? (
          <p className="whitespace-pre-wrap text-xs leading-6 text-slate-600">{results.summary}</p>
        ) : (
          <p className="text-xs text-slate-400">No executive summary was provided.</p>
        )}
      </ResultsSection>

      <ResultsSection title="2. Document Comparison Table">
        {comparisonRows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  <th className="px-3 py-2.5 font-semibold first:pl-0">Finding</th>
                  <th className="px-3 py-2.5 font-semibold">Category</th>
                  <th className="px-3 py-2.5 font-semibold">Source document</th>
                  <th className="px-3 py-2.5 font-semibold">Extracted value</th>
                  <th className="px-3 py-2.5 font-semibold">Source excerpt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {comparisonRows.map(({ finding, source }, index) => (
                  <tr
                    key={`${finding.title}-${source.documentId}-${index}`}
                    className="align-top text-xs text-slate-600"
                  >
                    <td className="px-3 py-3 first:pl-0">{finding.title}</td>
                    <td className="px-3 py-3 capitalize">{finding.category}</td>
                    <td className="px-3 py-3">{source.documentName}</td>
                    <td className="px-3 py-3">{source.extractedValue}</td>
                    <td className="whitespace-pre-wrap px-3 py-3">{source.sourceExcerpt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-400">No document comparison rows were provided.</p>
        )}
      </ResultsSection>

      <ResultsSection title="3. Identified Discrepancies">
        <FindingList
          findings={discrepancies}
          showSeverity
          emptyMessage="No discrepancies were provided."
        />
      </ResultsSection>

      <ResultsSection title="4. Missing Information">
        {results.missingInformation.length > 0 ? (
          <ul className="space-y-2">
            {results.missingInformation.map(({ item }, index) => (
              <li
                key={`${item}-${index}`}
                className="rounded-lg border border-slate-200 px-4 py-3 text-xs leading-5 text-slate-700"
              >
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-400">No missing information findings were provided.</p>
        )}
      </ResultsSection>

      <ResultsSection title="5. Key Information Extracted">
        {results.keyInformation.length > 0 ? (
          <div className="space-y-3">
            {results.keyInformation.map((item, index) => (
              <KeyInformationCard
                key={`${item.documentId}-${index}`}
                item={item}
              />
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">No extracted information was provided.</p>
        )}
      </ResultsSection>
    </div>
  )
}
