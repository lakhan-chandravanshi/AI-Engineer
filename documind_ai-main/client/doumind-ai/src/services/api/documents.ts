import type { ApiResponse, PaginatedApiResponse } from '../../types/api'
import type {
  DocumentMetadataApiResponse,
  UploadedDocumentApiResponse,
  UploadedDocumentMetadata,
} from '../../types/document'
import { apiClient } from './client'

export async function uploadDocuments(
  files: File[],
  onProgress?: (progress: number) => void,
): Promise<UploadedDocumentMetadata[]> {
  const formData = new FormData()
  files.forEach((file) => formData.append('files', file))

  const response = await apiClient.post<ApiResponse<UploadedDocumentApiResponse[]>>(
    '/documents/upload',
    formData,
    {
      onUploadProgress: (event) => {
        if (event.total && event.total > 0) {
          onProgress?.((event.loaded / event.total) * 100)
        }
      },
    },
  )

  return response.data.data.map(
    ({
      id,
      name,
      mimeType,
      size,
      uploadedAt,
      extractionStatus,
      extractionError,
    }) => ({
      id,
      name,
      mimeType,
      size,
      uploadedAt,
      extractionStatus,
      ...(extractionError ? { extractionError } : {}),
    }),
  )
}

export async function getDocumentCount(): Promise<number> {
  const response = await apiClient.get<PaginatedApiResponse<DocumentMetadataApiResponse>>(
    '/documents',
    { params: { page: 1, limit: 1 } },
  )

  return response.data.pagination.total
}
