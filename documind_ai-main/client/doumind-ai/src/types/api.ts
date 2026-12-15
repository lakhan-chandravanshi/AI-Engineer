export interface ApiResponse<TData> {
  success: boolean
  data: TData
}

export interface ApiErrorResponse {
  success: false
  error?: {
    message: string
    details?: unknown
  }
}

export interface PaginationMetadata {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedApiResponse<TItem> extends ApiResponse<TItem[]> {
  pagination: PaginationMetadata
}
