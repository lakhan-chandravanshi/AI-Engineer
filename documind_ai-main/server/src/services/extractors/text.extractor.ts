import { DocumentExtractionError } from "../../errors/document-extraction-error.js";
import type { DocumentExtractionResult } from "../../types/document.js";
import type { DocumentExtractor } from "./document-extractor.js";
import { decodeUtf8, ensureExtractedText, readDocumentFile } from "./extractor-utils.js";

export class TextExtractor implements DocumentExtractor {
  async extract(filePath: string): Promise<DocumentExtractionResult> {
    const contents = await readDocumentFile(filePath);
    let text: string;

    try {
      text = ensureExtractedText(decodeUtf8(contents));
    } catch (error) {
      if (error instanceof DocumentExtractionError) {
        throw error;
      }

      throw new DocumentExtractionError("Text file could not be decoded", { cause: error });
    }

    return {
      text,
      metadata: {
        extractor: "text",
        characterCount: text.length,
      },
    };
  }
}
