import { parse } from "csv-parse/sync";
import { DocumentExtractionError } from "../../errors/document-extraction-error.js";
import type { DocumentExtractionResult } from "../../types/document.js";
import type { DocumentExtractor } from "./document-extractor.js";
import { decodeUtf8, readDocumentFile } from "./extractor-utils.js";

export class CSVExtractor implements DocumentExtractor {
  async extract(filePath: string): Promise<DocumentExtractionResult> {
    const contents = await readDocumentFile(filePath);
    let rows: string[][];

    try {
      const csvText = decodeUtf8(contents);

      if (csvText.trim().length === 0) {
        throw new DocumentExtractionError("CSV file is empty");
      }

      rows = parse(csvText, {
        bom: true,
        skip_empty_lines: true,
      });
    } catch (error) {
      if (error instanceof DocumentExtractionError) {
        throw error;
      }

      throw new DocumentExtractionError("CSV file is malformed or could not be parsed", {
        cause: error,
      });
    }

    const headers = rows[0];

    if (!headers || headers.length === 0) {
      throw new DocumentExtractionError("CSV file contains no rows");
    }

    const headerNames = headers.map((header, index) => {
      const trimmedHeader = header.trim();
      return trimmedHeader.length > 0 ? trimmedHeader : `Column ${index + 1}`;
    });

    const lines = [
      `Headers: ${headerNames.map((header) => JSON.stringify(header)).join(", ")}`,
      ...rows.slice(1).map((row, rowIndex) => {
        const values = headerNames.map(
          (header, columnIndex) => `${JSON.stringify(header)}: ${JSON.stringify(row[columnIndex] ?? "")}`,
        );
        return `Row ${rowIndex + 1}: ${values.join("; ")}`;
      }),
    ];
    const text = lines.join("\n");

    return {
      text,
      metadata: {
        extractor: "csv-parse",
        characterCount: text.length,
        rowCount: rows.length - 1,
      },
    };
  }
}
