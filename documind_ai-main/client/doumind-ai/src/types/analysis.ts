import type { AnalysisResultsData } from './analysisResults'
import type { PaginationMetadata } from './api'

export type AnalysisStatus = 'Completed' | 'Pending' | 'In progress' | 'Failed'
export type ApiAnalysisStatus = 'COMPLETED' | 'PENDING' | 'PROCESSING' | 'FAILED'

export interface AnalysisSummary {
  id: string
  instruction: string
  documentCount: number
  status: AnalysisStatus
  createdAt: string
  summary: string | null
}

export interface AnalysisHistoryResult {
  analyses: AnalysisSummary[]
  pagination: PaginationMetadata
}

export interface CreateAnalysisRequest {
  documentIds: string[]
  instruction: string
}

export interface AnalysisRecord extends AnalysisSummary {
  documentIds: string[]
  results: AnalysisResultsData | null
}

export interface AnalysisHistoryApiItem {
  id: string
  instruction: string
  status: ApiAnalysisStatus
  summary: string | null
  createdAt: string
  updatedAt: string
  documents: Array<{
    id: string
    originalName: string
  }>
  documentCount: number
}

export interface AnalysisDetailApiResponse {
  id: string
  instruction: string
  status: ApiAnalysisStatus
  summary: string | null
  result: AnalysisResultsData | null
  documents: Array<{
    id: string
    originalName: string
    mimeType: string
    fileSize: number
  }>
  createdAt: string
  updatedAt: string
}

export interface CreateAnalysisApiResponse extends AnalysisResultsData {
  id: string
  instruction: string
  status: ApiAnalysisStatus
  createdAt: string
  updatedAt: string
}
