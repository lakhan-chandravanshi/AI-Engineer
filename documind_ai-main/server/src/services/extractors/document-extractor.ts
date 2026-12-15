import type { DocumentExtractionResult } from "../../types/document.js";

export interface DocumentExtractor {
  extract(filePath: string): Promise<DocumentExtractionResult>;
}
