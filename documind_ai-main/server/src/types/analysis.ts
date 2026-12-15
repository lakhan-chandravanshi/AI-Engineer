import type { AnalysisStatus } from "@prisma/client";
import type { AnalysisResult } from "../services/ai/analysis.schemas.js";

export interface AnalysisResponse extends AnalysisResult {
  id: string;
  instruction: string;
  status: AnalysisStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AnalysisHistoryItem {
  id: string;
  instruction: string;
  status: AnalysisStatus;
  summary: string | null;
  createdAt: string;
  updatedAt: string;
  documents: Array<{
    id: string;
    originalName: string;
  }>;
  documentCount: number;
}

export interface AnalysisDetailResponse {
  id: string;
  instruction: string;
  status: AnalysisStatus;
  summary: string | null;
  result: AnalysisResult | null;
  documents: Array<{
    id: string;
    originalName: string;
    mimeType: string;
    fileSize: number;
  }>;
  createdAt: string;
  updatedAt: string;
}
