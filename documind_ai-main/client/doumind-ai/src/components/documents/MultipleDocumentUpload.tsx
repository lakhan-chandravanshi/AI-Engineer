import { useId, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import { FileText, FileUp, Image, LoaderCircle, Trash2 } from 'lucide-react'

export interface UploadFileInfo {
  id: string
  file: File
  name: string
  size: number
  extension: string
}

export interface MultipleDocumentUploadProps {
  onUpload: (files: File[], onProgress: (progress: number) => void) => Promise<void>
  maxFileSizeBytes?: number
  maxFiles?: number
}

const DEFAULT_MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024
const DEFAULT_MAX_FILES = 10
const supportedExtensions = new Set(['pdf', 'txt', 'csv', 'jpg', 'jpeg', 'png'])
const imageExtensions = new Set(['jpg', 'jpeg', 'png'])

function getExtension(fileName: string): string {
  const lastDotIndex = fileName.lastIndexOf('.')
  return lastDotIndex < 0 ? '' : fileName.slice(lastDotIndex + 1).toLowerCase()
}

function formatFileSize(size: number): string {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Upload failed due to an unexpected error. Please try again.'
}

export function MultipleDocumentUpload({
  onUpload,
  maxFileSizeBytes = DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles = DEFAULT_MAX_FILES,
}: MultipleDocumentUploadProps) {
  const inputId = useId()
  const [selectedFiles, setSelectedFiles] = useState<UploadFileInfo[]>([])
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  function addFiles(fileList: FileList | File[]) {
    const acceptedFiles: UploadFileInfo[] = []
    const errors: string[] = []
    const availableSlots = Math.max(0, maxFiles - selectedFiles.length)

    Array.from(fileList).forEach((file) => {
      const extension = getExtension(file.name)
      if (!supportedExtensions.has(extension)) {
        errors.push(`${file.name}: Unsupported file type. Choose PDF, TXT, CSV, PNG, or JPG.`)
      } else if (file.size > maxFileSizeBytes) {
        errors.push(
          `${file.name}: File is ${formatFileSize(file.size)}; the maximum allowed size is ${formatFileSize(maxFileSizeBytes)}.`,
        )
      } else if (acceptedFiles.length >= availableSlots) {
        errors.push(`${file.name}: You can upload at most ${maxFiles} files per batch.`)
      } else {
        acceptedFiles.push({
          id: crypto.randomUUID(),
          file,
          name: file.name,
          size: file.size,
          extension,
        })
      }
    })

    if (acceptedFiles.length > 0) {
      setSelectedFiles((currentFiles) => [...currentFiles, ...acceptedFiles])
      setSuccessMessage(null)
    }
    setValidationErrors(errors)
  }

  function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) addFiles(event.target.files)
    event.target.value = ''
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsDragging(false)
    if (!isUploading && event.dataTransfer.files.length > 0) {
      addFiles(event.dataTransfer.files)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (selectedFiles.length === 0 || isUploading) return

    setValidationErrors([])
    setSuccessMessage(null)
    setUploadProgress(0)
    setIsUploading(true)
    try {
      await onUpload(
        selectedFiles.map(({ file }) => file),
        (progress) => {
          setUploadProgress(Math.min(100, Math.max(0, Math.round(progress))))
        },
      )
      setUploadProgress(100)
      setSelectedFiles([])
      setSuccessMessage('Documents uploaded successfully.')
    } catch (error: unknown) {
      setValidationErrors([getErrorMessage(error)])
    } finally {
      setIsUploading(false)
    }
  }

  function removeFile(fileId: string) {
    setSelectedFiles((currentFiles) => currentFiles.filter(({ id }) => id !== fileId))
    setSuccessMessage(null)
  }

  return (
    <section
      className="mb-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-6"
      aria-labelledby="multiple-upload-heading"
    >
      <div className="mb-4">
        <h2 id="multiple-upload-heading" className="font-[Manrope] text-sm font-bold text-slate-800">
          Upload documents
        </h2>
        <p className="mt-1 text-[11px] leading-5 text-slate-500">
          Add PDFs, text files, CSVs, or supported image files to your workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <input
          id={inputId}
          className="peer sr-only"
          type="file"
          accept=".pdf,.txt,.csv,.jpg,.jpeg,.png"
          multiple
          disabled={isUploading}
          aria-label="Select multiple documents to upload"
          onChange={handleFileSelection}
        />
        <label
          htmlFor={inputId}
          className={`flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center transition ${
            isDragging
              ? 'border-orange-400 bg-orange-50'
              : 'border-slate-300 bg-slate-50/60 hover:border-orange-300 hover:bg-orange-50/40'
          } ${isUploading ? 'pointer-events-none opacity-60' : ''}`}
          onDragOver={(event) => {
            event.preventDefault()
            if (!isUploading) setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <span className="mb-2 flex size-9 items-center justify-center rounded-lg bg-white text-orange-600 shadow-sm">
            <FileUp size={18} />
          </span>
          <span className="text-xs font-semibold text-slate-700">
            Drop files here, or <span className="text-orange-700">browse</span>
          </span>
          <span className="mt-1.5 text-[10px] text-slate-400">
            PDF, TXT, CSV, PNG, or JPG · up to {formatFileSize(maxFileSizeBytes)} each · maximum {maxFiles} files
          </span>
        </label>

        {selectedFiles.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200" aria-label="Selected files">
            {selectedFiles.map((selectedFile) => {
              const isImage = imageExtensions.has(selectedFile.extension)
              const FileIcon = isImage ? Image : FileText
              return (
                <li key={selectedFile.id} className="flex items-center gap-3 px-3 py-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-700">
                    <FileIcon size={17} strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-700">
                      {selectedFile.name}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-slate-400">
                      {selectedFile.extension.toUpperCase()} · {formatFileSize(selectedFile.size)}
                    </span>
                  </span>
                  <button
                    className="rounded-md p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                    type="button"
                    aria-label={`Remove ${selectedFile.name}`}
                    disabled={isUploading}
                    onClick={() => removeFile(selectedFile.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        {isUploading && (
          <div className="mt-4" role="status" aria-live="polite">
            <div className="mb-1.5 flex items-center justify-between text-[10px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <LoaderCircle size={12} className="animate-spin text-orange-600" />
                Uploading documents...
              </span>
              <span>{uploadProgress}%</span>
            </div>
            <div
              className="h-1.5 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label="Upload progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={uploadProgress}
            >
              <div
                className="h-full rounded-full bg-orange-600 transition-[width] duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {validationErrors.length > 0 && (
          <ul className="mt-3 space-y-1 text-[11px] text-rose-600" role="alert">
            {validationErrors.map((error, index) => (
              <li key={`${error}-${index}`}>{error}</li>
            ))}
          </ul>
        )}
        {successMessage && (
          <p className="mt-3 text-[11px] font-medium text-emerald-700" role="status">
            {successMessage}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[10px] text-slate-400">
            {selectedFiles.length} {selectedFiles.length === 1 ? 'file' : 'files'} selected
          </p>
          <button
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 text-xs font-semibold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
            type="submit"
            disabled={selectedFiles.length === 0 || isUploading}
          >
            {isUploading && <LoaderCircle size={15} className="animate-spin" />}
            {isUploading ? 'Uploading...' : 'Upload Documents'}
          </button>
        </div>
      </form>
    </section>
  )
}
