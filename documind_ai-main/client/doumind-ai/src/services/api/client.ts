import axios from 'axios'
import type { ApiErrorResponse } from '../../types/api'
import { getStoredAuthSession } from './authStorage'

export class ApiRequestError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
  }
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 30_000,
  headers: {
    Accept: 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const session = getStoredAuthSession()
  if (session?.accessToken) {
    config.headers.Authorization = `Bearer ${session.accessToken}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!axios.isAxiosError<ApiErrorResponse>(error)) {
      return Promise.reject(error)
    }

    const message = error.response?.data?.error?.message
      ?? (error.code === 'ECONNABORTED' ? 'The API request timed out.' : error.message)

    return Promise.reject(new ApiRequestError(message, error.response?.status))
  },
)
