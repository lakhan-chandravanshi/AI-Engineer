import type { ApiResponse, PaginatedApiResponse } from '../../types/api'
import type {
  AnalysisDetailApiResponse,
  AnalysisHistoryApiItem,
  AnalysisHistoryResult,
  AnalysisRecord,
  AnalysisSummary,
  ApiAnalysisStatus,
  CreateAnalysisApiResponse,
  CreateAnalysisRequest,
} from '../../types/analysis'
import type { AnalysisResultsData } from '../../types/analysisResults'
import { apiClient } from './client'

function toAnalysisStatus(status: ApiAnalysisStatus): AnalysisSummary['status'] {
  switch (status) {
    case 'COMPLETED':
      return 'Completed'
    case 'PENDING':
      return 'Pending'
    case 'PROCESSING':
      return 'In progress'
    case 'FAILED':
      return 'Failed'
    default:
      throw new Error(`Unsupported analysis status: ${status}`)
  }
}

function toAnalysisResults(
  response: CreateAnalysisApiResponse,
): AnalysisResultsData {
  return {
    summary: response.summary,
    summaryProvenance: response.summaryProvenance,
    findings: response.findings,
    missingInformation: response.missingInformation,
    keyInformation: response.keyInformation,
  }
}

function toAnalysisSummary(item: AnalysisHistoryApiItem): AnalysisSummary {
  return {
    id: item.id,
    instruction: item.instruction,
    documentCount: item.documentCount,
    status: toAnalysisStatus(item.status),
    createdAt: item.createdAt,
    summary: item.summary,
  }
}

export async function createAnalysis(
  request: CreateAnalysisRequest,
): Promise<AnalysisRecord> {
  const response = await apiClient.post<ApiResponse<CreateAnalysisApiResponse>>(
    '/analysis',
    request,
  )
  const analysis = response.data.data

  return {
    id: analysis.id,
    instruction: analysis.instruction,
    documentCount: request.documentIds.length,
    status: toAnalysisStatus(analysis.status),
    createdAt: analysis.createdAt,
    summary: analysis.summary,
    documentIds: request.documentIds,
    results: toAnalysisResults(analysis),
  }
}

export async function getAnalysis(analysisId: string): Promise<AnalysisRecord> {
  const response = await apiClient.get<ApiResponse<AnalysisDetailApiResponse>>(
    `/analysis/${encodeURIComponent(analysisId)}`,
  )
  const analysis = response.data.data

  return {
    id: analysis.id,
    instruction: analysis.instruction,
    documentCount: analysis.documents.length,
    status: toAnalysisStatus(analysis.status),
    createdAt: analysis.createdAt,
    summary: analysis.summary,
    documentIds: analysis.documents.map((document) => document.id),
    results: analysis.result,
  }
}

export async function getAnalysisHistory(
  page = 1,
  limit = 20,
): Promise<AnalysisHistoryResult> {
  const response = await apiClient.get<PaginatedApiResponse<AnalysisHistoryApiItem>>(
    '/analysis',
    { params: { page, limit } },
  )
  return {
    analyses: response.data.data.map(toAnalysisSummary),
    pagination: response.data.pagination,
  }
}

export async function getPendingAnalyses(
  page = 1,
  limit = 20,
): Promise<AnalysisHistoryResult> {
  const response = await apiClient.get<PaginatedApiResponse<AnalysisHistoryApiItem>>(
    '/analysis/pending',
    { params: { page, limit } },
  )
  return {
    analyses: response.data.data.map(toAnalysisSummary),
    pagination: response.data.pagination,
  }
}
