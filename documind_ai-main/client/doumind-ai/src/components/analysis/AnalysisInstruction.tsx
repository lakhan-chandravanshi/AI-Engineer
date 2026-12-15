import { useState, type FormEvent } from 'react'
import { LoaderCircle, Sparkles } from 'lucide-react'

interface AnalysisInstructionProps {
  uploadedDocumentCount: number
  onAnalyze: (instruction: string) => Promise<void>
}

interface PromptSuggestionProps {
  prompt: string
  onSelect: (prompt: string) => void
}

const promptSuggestions = [
  'Compare all uploaded documents.',
  'Identify inconsistencies.',
  'Extract key dates and financial values.',
  'Identify missing information.',
  'Compare company financial positions.',
]
const MAX_INSTRUCTION_LENGTH = 10_000

function PromptSuggestion({ prompt, onSelect }: PromptSuggestionProps) {
  return (
    <button
      className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-800"
      type="button"
      onClick={() => onSelect(prompt)}
    >
      {prompt}
    </button>
  )
}

export function AnalysisInstruction({
  uploadedDocumentCount,
  onAnalyze,
}: AnalysisInstructionProps) {
  const [instruction, setInstruction] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const hasInstruction = instruction.trim().length > 0
  const hasDocuments = uploadedDocumentCount > 0

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!hasInstruction || !hasDocuments || isAnalyzing) return

    setErrorMessage(null)
    setIsAnalyzing(true)
    try {
      await onAnalyze(instruction.trim())
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Analysis could not be started. Please try again.',
      )
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <section
      id="new-analysis"
      className="mb-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-6"
      aria-labelledby="analysis-instruction-heading"
    >
      <div className="mb-5 flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-700">
          <Sparkles size={17} />
        </span>
        <div>
          <h2 id="analysis-instruction-heading" className="font-[Manrope] text-sm font-bold text-slate-800">
            Create a new analysis
          </h2>
          <p className="mt-1 text-[11px] leading-5 text-slate-500">
            Tell us what to look for across your uploaded documents.
          </p>
        </div>
      </div>

      <div className="mb-4">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.8px] text-slate-400">
          Try a suggestion
        </p>
        <div className="flex flex-wrap gap-2">
          {promptSuggestions.map((prompt) => (
            <PromptSuggestion key={prompt} prompt={prompt} onSelect={setInstruction} />
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <label
          htmlFor="analysis-instruction"
          className="mb-2 block text-xs font-semibold text-slate-700"
        >
          Analysis instructions
        </label>
        <textarea
          id="analysis-instruction"
          className="min-h-32 w-full resize-y rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-3 text-xs leading-5 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-50 disabled:cursor-not-allowed disabled:opacity-60"
          placeholder="For example: Compare the financial positions of each company and highlight key differences..."
          value={instruction}
          maxLength={MAX_INSTRUCTION_LENGTH}
          onChange={(event) => {
            setInstruction(event.target.value)
            setErrorMessage(null)
          }}
          disabled={isAnalyzing}
          aria-describedby="instruction-help instruction-counter"
          aria-invalid={!hasInstruction}
        />
        <div className="mt-2 flex items-center justify-between gap-4">
          <p id="instruction-help" className="text-[10px] text-slate-400">
            {!hasInstruction ? 'Enter an instruction to enable analysis.' : 'Be specific for more useful results.'}
          </p>
          <span id="instruction-counter" aria-live="polite" className="shrink-0 text-[10px] tabular-nums text-slate-400">
            {instruction.length} / {MAX_INSTRUCTION_LENGTH} characters
          </span>
        </div>

        {!hasDocuments && (
          <p className="mt-3 text-xs text-orange-700" role="status">
            Upload at least one document before starting an analysis.
          </p>
        )}
        {errorMessage && (
          <p className="mt-3 text-xs text-rose-600" role="alert">
            {errorMessage}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-[10px] text-slate-400">
            {uploadedDocumentCount} {uploadedDocumentCount === 1 ? 'document' : 'documents'} available
          </p>
          <button
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 text-xs font-semibold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
            type="submit"
            disabled={!hasDocuments || !hasInstruction || isAnalyzing}
          >
            {isAnalyzing ? (
              <>
                <LoaderCircle size={15} className="animate-spin" />
                Analyzing documents...
              </>
            ) : (
              <>
                <Sparkles size={15} />
                Analyze Documents
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  )
}
