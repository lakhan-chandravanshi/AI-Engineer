import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DocumentExtractionError } from "../../errors/document-extraction-error.js";
import { getAllowedDocumentType } from "../document-file-type.js";
import { CSVExtractor } from "./csv.extractor.js";
import { ImageExtractor } from "./image.extractor.js";
import { PDFExtractor } from "./pdf.extractor.js";
import { TextExtractor } from "./text.extractor.js";
import { selectDocumentExtractor } from "./extractor-factory.js";

let fixtureDirectory: string;

const createFixture = async (name: string, contents: string): Promise<string> => {
  const filePath = join(fixtureDirectory, name);
  await writeFile(filePath, contents, "utf8");
  return filePath;
};

beforeEach(async () => {
  fixtureDirectory = await mkdtemp(join(tmpdir(), "documind-extractors-"));
});

afterEach(async () => {
  await rm(fixtureDirectory, { recursive: true, force: true });
});

describe("document extractors", () => {
  it("extracts UTF-8 text and reports character metadata", async () => {
    const filePath = await createFixture("notes.txt", "Synthetic document text.");
    const result = await new TextExtractor().extract(filePath);

    expect(result.text).toBe("Synthetic document text.");
    expect(result.metadata).toMatchObject({
      extractor: "text",
      characterCount: result.text.length,
    });
  });

  it("rejects empty and unreadable text files", async () => {
    const emptyFile = await createFixture("empty.txt", "");
    const extractor = new TextExtractor();

    await expect(extractor.extract(emptyFile)).rejects.toBeInstanceOf(
      DocumentExtractionError,
    );
    await expect(extractor.extract(join(fixtureDirectory, "missing.txt"))).rejects.toBeInstanceOf(
      DocumentExtractionError,
    );
  });

  it("converts CSV headers and quoted rows to structured text", async () => {
    const filePath = await createFixture(
      "sample.csv",
      'name,notes\nExample,"quoted, value"\n',
    );
    const result = await new CSVExtractor().extract(filePath);

    expect(result.text).toContain('Row 1: "name": "Example"; "notes": "quoted, value"');
    expect(result.metadata).toMatchObject({ extractor: "csv-parse", rowCount: 1 });
  });

  it("rejects malformed CSV and corrupted PDFs", async () => {
    const malformedCsv = await createFixture("malformed.csv", 'name,notes\nExample,"open\n');
    const corruptedPdf = await createFixture("corrupted.pdf", "not a PDF");

    await expect(new CSVExtractor().extract(malformedCsv)).rejects.toBeInstanceOf(
      DocumentExtractionError,
    );
    await expect(new PDFExtractor().extract(corruptedPdf)).rejects.toBeInstanceOf(
      DocumentExtractionError,
    );
  });

  it("uses OCR results and always terminates its worker", async () => {
    const worker = {
      recognize: vi.fn(async () => ({
        data: { text: "Synthetic image text", confidence: 92 },
      })),
      terminate: vi.fn(async () => undefined),
    };
    const extractor = new ImageExtractor(async () => worker);
    const result = await extractor.extract("synthetic.png");

    expect(result.text).toBe("Synthetic image text");
    expect(result.metadata).toMatchObject({
      extractor: "tesseract.js",
      confidence: 92,
    });
    expect(worker.recognize).toHaveBeenCalledWith("synthetic.png");
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it("rejects blank OCR output and still terminates its worker", async () => {
    const worker = {
      recognize: vi.fn(async () => ({
        data: { text: "  ", confidence: 0 },
      })),
      terminate: vi.fn(async () => undefined),
    };
    const extractor = new ImageExtractor(async () => worker);

    await expect(extractor.extract("blank.png")).rejects.toBeInstanceOf(
      DocumentExtractionError,
    );
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it("selects extractors only for supported extension and MIME pairs", () => {
    expect(getAllowedDocumentType("scan.jpeg", "image/jpeg")?.kind).toBe("image");
    expect(selectDocumentExtractor("records.csv", "text/csv")).toBeInstanceOf(CSVExtractor);
    expect(getAllowedDocumentType("photo.png", "text/plain")).toBeUndefined();
  });
});
