import { readFile } from "node:fs/promises";
import { DocumentExtractionError } from "../../errors/document-extraction-error.js";

export const readDocumentFile = async (filePath: string): Promise<Buffer> => {
  try {
    const contents = await readFile(filePath);

    if (contents.length === 0) {
      throw new DocumentExtractionError("Document is empty");
    }

    return contents;
  } catch (error) {
    if (error instanceof DocumentExtractionError) {
      throw error;
    }

    throw new DocumentExtractionError("Document could not be read", { cause: error });
  }
};

export const decodeUtf8 = (contents: Buffer): string => {
  if (contents.includes(0)) {
    throw new DocumentExtractionError("Document contains binary data");
  }

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(contents);
  } catch (error) {
    throw new DocumentExtractionError("Document is not valid UTF-8 text", { cause: error });
  }
};

export const ensureExtractedText = (text: string): string => {
  if (text.trim().length === 0) {
    throw new DocumentExtractionError("No readable text was found");
  }

  return text;
};
