import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { DocumentExtractionError } from "../../errors/document-extraction-error.js";
import type { DocumentExtractionResult } from "../../types/document.js";
import type { DocumentExtractor } from "./document-extractor.js";
import { ensureExtractedText, readDocumentFile } from "./extractor-utils.js";

export class PDFExtractor implements DocumentExtractor {
  async extract(filePath: string): Promise<DocumentExtractionResult> {
    const contents = await readDocumentFile(filePath);

    try {
      const parsed = await pdfParse(contents);
      const text = ensureExtractedText(parsed.text);

      return {
        text,
        metadata: {
          extractor: "pdf-parse",
          characterCount: text.length,
          pageCount: parsed.numpages,
        },
      };
    } catch (error) {
      if (error instanceof DocumentExtractionError) {
        throw error;
      }

      throw new DocumentExtractionError("PDF is corrupted or could not be parsed", {
        cause: error,
      });
    }
  }
}
