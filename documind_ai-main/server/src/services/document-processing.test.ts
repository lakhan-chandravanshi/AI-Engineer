import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { updateDocument } = vi.hoisted(() => ({
  updateDocument: vi.fn(),
}));

vi.mock("../config/database.js", () => ({
  prisma: {
    document: {
      update: updateDocument,
    },
  },
}));

import { processStoredDocument } from "./document-processing.service.js";

const document = {
  id: "00000000-0000-4000-8000-000000000001",
  originalName: "synthetic.txt",
  storedName: "synthetic.txt",
  mimeType: "text/plain",
  fileSize: 24,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

let fixtureDirectory: string;

beforeEach(async () => {
  fixtureDirectory = await mkdtemp(join(tmpdir(), "documind-processing-"));
  updateDocument.mockReset();
});

afterEach(async () => {
  await rm(fixtureDirectory, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe("processStoredDocument", () => {
  it("persists extracted text and marks the existing document completed", async () => {
    const filePath = join(fixtureDirectory, "synthetic.txt");
    await writeFile(filePath, "Synthetic extracted text.", "utf8");
    updateDocument
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ extractionStatus: "COMPLETED" });

    const response = await processStoredDocument(document, filePath);

    expect(updateDocument).toHaveBeenNthCalledWith(1, {
      where: { id: document.id },
      data: { extractionStatus: "PROCESSING" },
    });
    expect(updateDocument).toHaveBeenNthCalledWith(2, {
      where: { id: document.id },
      data: {
        extractionStatus: "COMPLETED",
        extractedText: "Synthetic extracted text.",
      },
      select: { extractionStatus: true },
    });
    expect(response).toMatchObject({
      id: document.id,
      originalName: document.originalName,
      extractionStatus: "COMPLETED",
      extractedText: "Synthetic extracted text.",
      extractionMetadata: { extractor: "text" },
    });
  });

  it("marks unreadable files failed without replacing the document identity", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    updateDocument
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ extractionStatus: "FAILED" });

    const response = await processStoredDocument(
      document,
      join(fixtureDirectory, "missing.txt"),
    );

    expect(updateDocument).toHaveBeenNthCalledWith(2, {
      where: { id: document.id },
      data: { extractionStatus: "FAILED", extractedText: null },
      select: { extractionStatus: true },
    });
    expect(response).toMatchObject({
      id: document.id,
      originalName: document.originalName,
      extractionStatus: "FAILED",
      extractedText: null,
      extractionError: "Document could not be read",
    });
    expect(logError).toHaveBeenCalledOnce();
  });
});
