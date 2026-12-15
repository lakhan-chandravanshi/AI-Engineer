import Tesseract from "tesseract.js";
import { DocumentExtractionError } from "../../errors/document-extraction-error.js";
import type { DocumentExtractionResult } from "../../types/document.js";
import type { DocumentExtractor } from "./document-extractor.js";
import { ensureExtractedText } from "./extractor-utils.js";

interface OCRWorker {
  recognize(filePath: string): Promise<{ data: { text: string; confidence: number } }>;
  terminate(): Promise<unknown>;
}

type OCRWorkerFactory = () => Promise<OCRWorker>;

export class ImageExtractor implements DocumentExtractor {
  constructor(
    private readonly createWorker: OCRWorkerFactory = () => Tesseract.createWorker("eng"),
  ) {}

  async extract(filePath: string): Promise<DocumentExtractionResult> {
    let worker: OCRWorker;

    try {
      worker = await this.createWorker();
    } catch (error) {
      throw new DocumentExtractionError("OCR engine could not be initialized", { cause: error });
    }

    try {
      const result = await worker.recognize(filePath);
      const text = ensureExtractedText(result.data.text);

      return {
        text,
        metadata: {
          extractor: "tesseract.js",
          characterCount: text.length,
          confidence: result.data.confidence,
        },
      };
    } catch (error) {
      if (error instanceof DocumentExtractionError) {
        throw error;
      }

      throw new DocumentExtractionError("Image OCR failed", { cause: error });
    } finally {
      await worker.terminate();
    }
  }
}
