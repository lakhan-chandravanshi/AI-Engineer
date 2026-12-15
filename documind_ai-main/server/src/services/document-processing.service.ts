import type { DocumentExtractionResult } from "../types/document.js";
import { DocumentExtractionError } from "../errors/document-extraction-error.js";
import { prisma } from "../config/database.js";
import { selectDocumentExtractor } from "./extractors/extractor-factory.js";
import type { UploadedDocumentResponse } from "../types/api.js";

interface StoredDocument {
  id: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  fileSize: number;
  createdAt: Date;
}

const toResponse = (
  document: StoredDocument,
  extractionStatus: UploadedDocumentResponse["extractionStatus"],
  extractedText: string | null,
  extractionMetadata: DocumentExtractionResult["metadata"] | null,
  extractionError?: string,
): UploadedDocumentResponse => {
  const uploadedAt = document.createdAt.toISOString();

  return {
    id: document.id,
    name: document.originalName,
    size: document.fileSize,
    uploadedAt,
    originalName: document.originalName,
    storedName: document.storedName,
    mimeType: document.mimeType,
    fileSize: document.fileSize,
    extractionStatus,
    createdAt: uploadedAt,
    extractedText,
    extractionMetadata,
    ...(extractionError ? { extractionError } : {}),
  };
};

const getSafeExtractionError = (error: unknown): string => {
  if (error instanceof DocumentExtractionError) {
    return error.message;
  }

  return "Document extraction failed";
};

export const processStoredDocument = async (
  document: StoredDocument,
  filePath: string,
): Promise<UploadedDocumentResponse> => {
  await prisma.document.update({
    where: { id: document.id },
    data: { extractionStatus: "PROCESSING" },
  });

  let extraction: DocumentExtractionResult;

  try {
    const extractor = selectDocumentExtractor(document.originalName, document.mimeType);
    extraction = await extractor.extract(filePath);

    if (extraction.text.trim().length === 0) {
      throw new DocumentExtractionError("No readable text was found");
    }
  } catch (error) {
    console.error("Document extraction failed:", {
      documentId: document.id,
      originalName: document.originalName,
      error,
    });

    const failedDocument = await prisma.document.update({
      where: { id: document.id },
      data: { extractionStatus: "FAILED", extractedText: null },
      select: { extractionStatus: true },
    });

    return toResponse(
      document,
      failedDocument.extractionStatus,
      null,
      null,
      getSafeExtractionError(error),
    );
  }

  const completedDocument = await prisma.document.update({
    where: { id: document.id },
    data: {
      extractionStatus: "COMPLETED",
      extractedText: extraction.text,
    },
    select: { extractionStatus: true },
  });

  return toResponse(
    document,
    completedDocument.extractionStatus,
    extraction.text,
    extraction.metadata,
  );
};
