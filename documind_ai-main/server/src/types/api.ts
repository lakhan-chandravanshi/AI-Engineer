import type { ExtractionStatus } from "@prisma/client";
import type { ExtractionMetadata } from "./document.js";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    details?: unknown;
  };
}

export interface PaginationMetadata {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedApiResponse<T> extends ApiResponse<T[]> {
  data: T[];
  pagination: PaginationMetadata;
}

export interface HealthStatus {
  status: "ok";
  timestamp: string;
}

export interface UploadedDocumentResponse {
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  fileSize: number;
  extractionStatus: ExtractionStatus;
  createdAt: string;
  extractedText: string | null;
  extractionMetadata: ExtractionMetadata | null;
  extractionError?: string;
}
