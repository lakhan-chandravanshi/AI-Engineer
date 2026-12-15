import { DocumentExtractionError } from "../../errors/document-extraction-error.js";
import type { DocumentExtractor } from "./document-extractor.js";
import { CSVExtractor } from "./csv.extractor.js";
import { ImageExtractor } from "./image.extractor.js";
import { PDFExtractor } from "./pdf.extractor.js";
import { TextExtractor } from "./text.extractor.js";
import { getAllowedDocumentType } from "../document-file-type.js";

const extractors: Record<
  "pdf" | "text" | "csv" | "image",
  () => DocumentExtractor
> = {
  pdf: () => new PDFExtractor(),
  text: () => new TextExtractor(),
  csv: () => new CSVExtractor(),
  image: () => new ImageExtractor(),
};

export const selectDocumentExtractor = (
  originalName: string,
  mimeType: string,
): DocumentExtractor => {
  const fileType = getAllowedDocumentType(originalName, mimeType);

  if (!fileType) {
    throw new DocumentExtractionError("Unsupported document type");
  }

  return extractors[fileType.kind]();
};
