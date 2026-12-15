import type { PerDocumentAnalysis } from "./analysis.schemas.js";

export interface AIAnalysisDocument {
  id: string;
  originalName: string;
  extractedText: string;
}

export interface AIService {
  analyzeDocument(input: {
    instruction: string;
    document: AIAnalysisDocument;
  }): Promise<unknown>;
  compareDocuments(input: {
    instruction: string;
    documents: PerDocumentAnalysis[];
  }): Promise<unknown>;
}
