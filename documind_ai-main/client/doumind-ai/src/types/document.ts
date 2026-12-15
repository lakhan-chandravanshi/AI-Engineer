export type DocumentStatus = 'Ready' | 'Processing' | 'Failed'
export type ApiExtractionStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'

export interface DocumentSummary {
  id: string
  name: string
  fileType: string
  sizeLabel: string
  uploadedAt: string
  status: DocumentStatus
  pages: number
}

export interface UploadedDocumentMetadata {
  id: string
  name: string
  mimeType: string
  size: number
  uploadedAt: string
  extractionStatus: ApiExtractionStatus
  extractionError?: string
}

export interface DocumentExtractionMetadata {
  extractor: string
  characterCount: number
  pageCount?: number
  rowCount?: number
  confidence?: number
}

export interface UploadedDocumentApiResponse extends UploadedDocumentMetadata {
  originalName: string
  storedName: string
  fileSize: number
  createdAt: string
  extractedText: string | null
  extractionMetadata: DocumentExtractionMetadata | null
}

export interface DocumentMetadataApiResponse {
  id: string
  originalName: string
  storedName: string
  mimeType: string
  fileSize: number
  extractionStatus: ApiExtractionStatus
  createdAt: string
}
