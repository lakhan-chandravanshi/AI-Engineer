import { beforeEach, describe, expect, it, vi } from "vitest";
import { AnalysisError } from "../errors/analysis-error.js";
import { NotFoundError } from "../errors/not-found-error.js";

const {
  analysisCount,
  analysisFindMany,
  analysisFindUnique,
  documentCount,
  documentFindMany,
  documentFindUnique,
  transaction,
} = vi.hoisted(() => ({
  analysisCount: vi.fn(),
  analysisFindMany: vi.fn(),
  analysisFindUnique: vi.fn(),
  documentCount: vi.fn(),
  documentFindMany: vi.fn(),
  documentFindUnique: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("../config/database.js", () => ({
  prisma: {
    analysis: {
      count: analysisCount,
      findMany: analysisFindMany,
      findUnique: analysisFindUnique,
    },
    document: {
      count: documentCount,
      findMany: documentFindMany,
      findUnique: documentFindUnique,
    },
    $transaction: transaction,
  },
}));

import { AnalysisQueryService } from "./analysis-query.service.js";
import { DocumentQueryService } from "./document-query.service.js";

const analysisId = "00000000-0000-4000-8000-000000000003";
const documentId = "00000000-0000-4000-8000-000000000001";
const userId = "00000000-0000-4000-8000-000000000010";
const createdAt = new Date("2026-01-01T00:00:00.000Z");
const updatedAt = new Date("2026-01-01T00:01:00.000Z");
const structuredResult = {
  summary: "Synthetic analysis summary.",
  summaryProvenance: "ai_generated_interpretation",
  findings: [],
  missingInformation: [],
  keyInformation: [],
};

beforeEach(() => {
  analysisCount.mockReset();
  analysisFindMany.mockReset();
  analysisFindUnique.mockReset();
  documentCount.mockReset();
  documentFindMany.mockReset();
  documentFindUnique.mockReset();
  transaction.mockReset();
});

describe("query services", () => {
  it("returns paginated analysis history with associated document names", async () => {
    transaction.mockResolvedValue([
      3,
      [
        {
          id: analysisId,
          instruction: "Compare synthetic documents.",
          status: "COMPLETED",
          summary: structuredResult.summary,
          createdAt,
          updatedAt,
          documents: [
            {
              document: {
                id: documentId,
                originalName: "synthetic-report.txt",
              },
            },
          ],
        },
      ],
    ]);

    const response = await new AnalysisQueryService().getHistory(
      { page: 2, limit: 1 },
      userId,
    );

    expect(response).toMatchObject({
      data: [
        {
          id: analysisId,
          documents: [{ id: documentId, originalName: "synthetic-report.txt" }],
          documentCount: 1,
        },
      ],
      pagination: { page: 2, limit: 1, total: 3, totalPages: 3 },
    });

    expect(analysisFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId },
        skip: 1,
        take: 1,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      }),
    );
  });

  it("counts and returns pending or processing analyses across a user's history", async () => {
    transaction.mockResolvedValue([
      2,
      [
        {
          id: analysisId,
          instruction: "Analyze this pending document.",
          status: "PENDING",
          summary: null,
          createdAt,
          updatedAt,
          documents: [],
        },
      ],
    ]);

    const response = await new AnalysisQueryService().getPending(
      { page: 1, limit: 5 },
      userId,
    );

    expect(response.data.map((analysis) => analysis.status)).toEqual(["PENDING"]);
    expect(response.pagination).toMatchObject({
      page: 1,
      limit: 5,
      total: 2,
      totalPages: 1,
    });
    expect(analysisCount).toHaveBeenCalledWith({
      where: { userId, status: { in: ["PENDING", "PROCESSING"] } },
    });
    expect(analysisFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId, status: { in: ["PENDING", "PROCESSING"] } },
        skip: 0,
        take: 5,
      }),
    );
  });

  it("returns complete analysis results and associated source documents", async () => {
    analysisFindUnique.mockResolvedValue({
      id: analysisId,
      instruction: "Compare synthetic documents.",
      status: "COMPLETED",
      summary: structuredResult.summary,
      result: structuredResult,
      createdAt,
      updatedAt,
      documents: [
        {
          document: {
            id: documentId,
            originalName: "synthetic-report.txt",
            mimeType: "text/plain",
            fileSize: 64,
          },
        },
      ],
    });

    const response = await new AnalysisQueryService().getById(analysisId, userId);

    expect(response).toMatchObject({
      id: analysisId,
      result: structuredResult,
      documents: [
        {
          id: documentId,
          originalName: "synthetic-report.txt",
          mimeType: "text/plain",
        },
      ],
    });
  });

  it("returns paginated document metadata without extracted text", async () => {
    transaction.mockResolvedValue([
      4,
      [
        {
          id: documentId,
          originalName: "synthetic-report.txt",
          storedName: "generated-name.txt",
          mimeType: "text/plain",
          fileSize: 64,
          extractionStatus: "COMPLETED",
          createdAt,
        },
      ],
    ]);

    const response = await new DocumentQueryService().getAll({ page: 1, limit: 2 }, userId);

    expect(response).toMatchObject({
      data: [
        {
          id: documentId,
          originalName: "synthetic-report.txt",
          storedName: "generated-name.txt",
          extractionStatus: "COMPLETED",
          createdAt: createdAt.toISOString(),
        },
      ],
      pagination: { page: 1, limit: 2, total: 4, totalPages: 2 },
    });
    expect(response.data[0]).not.toHaveProperty("extractedText");
  });

  it("returns 404 errors for missing analysis and document records", async () => {
    analysisFindUnique.mockResolvedValue(null);
    documentFindUnique.mockResolvedValue(null);

    await expect(
      new AnalysisQueryService().getById(analysisId, userId),
    ).rejects.toBeInstanceOf(AnalysisError);
    await expect(
      new DocumentQueryService().getById(documentId, userId),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
