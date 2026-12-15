import type { ExtractionStatus } from "@prisma/client";

export interface ExtractionMetadata {
  extractor: string;
  characterCount: number;
  pageCount?: number;
  rowCount?: number;
  confidence?: number;
}

export interface DocumentExtractionResult {
  text: string;
  metadata: ExtractionMetadata;
}

export type SupportedDocumentKind = "pdf" | "text" | "csv" | "image";

export interface AllowedDocumentType {
  kind: SupportedDocumentKind;
  extension: string;
  storedExtension: string;
}

export interface DocumentMetadataResponse {
  id: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  fileSize: number;
  extractionStatus: ExtractionStatus;
  createdAt: string;
}
