import type { ApiResponse } from '../../types/api'
import type { AuthResponse, LoginRequest, RegistrationRequest } from '../../types/auth'
import { apiClient } from './client'

export async function register(request: RegistrationRequest): Promise<AuthResponse> {
  const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/register', request)
  return response.data.data
}

export async function login(request: LoginRequest): Promise<AuthResponse> {
  const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', request)
  return response.data.data
}

export async function logout(): Promise<void> {
  await apiClient.post<ApiResponse<{ message: string }>>('/auth/logout')
}
