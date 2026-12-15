import { beforeEach, describe, expect, it, vi } from "vitest";
import { AnalysisError } from "../errors/analysis-error.js";
import type { AIService } from "./ai/ai-service.js";
import { MockAIService } from "./ai/mock-ai.service.js";
import { createAIService } from "./ai/ai-service.factory.js";

const { findDocuments, createAnalysis, updateAnalysis } = vi.hoisted(() => ({
  findDocuments: vi.fn(),
  createAnalysis: vi.fn(),
  updateAnalysis: vi.fn(),
}));

vi.mock("../config/database.js", () => ({
  prisma: {
    document: { findMany: findDocuments },
    analysis: {
      create: createAnalysis,
      update: updateAnalysis,
    },
  },
}));

import { AnalysisService } from "./analysis.service.js";

const firstDocument = {
  id: "00000000-0000-4000-8000-000000000001",
  originalName: "synthetic-company-a.txt",
  mimeType: "text/plain",
  extractionStatus: "COMPLETED",
  extractedText: "Revenue: 500000\nSynthetic company A report.",
};
const secondDocument = {
  id: "00000000-0000-4000-8000-000000000002",
  originalName: "synthetic-company-b.txt",
  mimeType: "text/plain",
  extractionStatus: "COMPLETED",
  extractedText: "Revenue: 450000\nSynthetic company B report.",
};
const analysisId = "00000000-0000-4000-8000-000000000003";
const userId = "00000000-0000-4000-8000-000000000010";
const createdAt = new Date("2026-01-01T00:00:00.000Z");
const updatedAt = new Date("2026-01-01T00:01:00.000Z");
const request = {
  documentIds: [firstDocument.id, secondDocument.id],
  instruction: "Compare the fictional reports.",
};

beforeEach(() => {
  findDocuments.mockReset();
  createAnalysis.mockReset();
  updateAnalysis.mockReset();
  findDocuments.mockResolvedValue([secondDocument, firstDocument]);
  createAnalysis.mockResolvedValue({ id: analysisId, createdAt });
  updateAnalysis.mockResolvedValue({
    id: analysisId,
    instruction: request.instruction,
    status: "COMPLETED",
    createdAt,
    updatedAt,
  });
});

describe("AnalysisService", () => {
  it("analyzes documents separately, compares structured facts, and persists cited results", async () => {
    const response = await new AnalysisService().createAnalysis(request, userId);

    expect(createAnalysis).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId,
          status: "PROCESSING",
          documents: {
            create: [
              { document: { connect: { id: firstDocument.id } } },
              { document: { connect: { id: secondDocument.id } } },
            ],
          },
        }),
      }),
    );
    expect(updateAnalysis).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: analysisId },
        data: expect.objectContaining({ status: "COMPLETED" }),
      }),
    );
    expect(response).toMatchObject({
      id: analysisId,
      status: "COMPLETED",
      summaryProvenance: "ai_generated_interpretation",
      findings: [
        {
          title: "Revenue mismatch",
          provenance: "ai_generated_interpretation",
          sources: [
            {
              documentId: firstDocument.id,
              documentName: firstDocument.originalName,
              extractedValue: "500000",
              provenance: "extracted_fact",
            },
            {
              documentId: secondDocument.id,
              documentName: secondDocument.originalName,
              extractedValue: "450000",
              provenance: "extracted_fact",
            },
          ],
        },
      ],
      keyInformation: expect.arrayContaining([
        {
          documentId: firstDocument.id,
          documentName: firstDocument.originalName,
          text: "Revenue: 500000",
          sourceExcerpt: "Revenue: 500000",
          provenance: "extracted_fact",
        },
      ]),
    });

    const savedResult = updateAnalysis.mock.calls[0]?.[0].data.result;
    expect(savedResult).toMatchObject({
      summaryProvenance: "ai_generated_interpretation",
    });
    expect(savedResult.findings[0].sources).toEqual(
      expect.arrayContaining([expect.objectContaining({ provenance: "extracted_fact" })]),
    );
  });

  it("reports missing document IDs before creating an analysis", async () => {
    findDocuments.mockResolvedValue([firstDocument]);

    await expect(new AnalysisService().createAnalysis(request, userId)).rejects.toMatchObject({
      statusCode: 404,
      details: { missingDocumentIds: [secondDocument.id] },
    } satisfies Partial<AnalysisError>);
    expect(createAnalysis).not.toHaveBeenCalled();
  });

  it("marks the analysis failed when a provider returns an invalid response", async () => {
    const invalidProvider: AIService = {
      analyzeDocument: vi.fn().mockResolvedValue({ invalid: true }),
      compareDocuments: vi.fn(),
    };

    await expect(
      new AnalysisService(invalidProvider).createAnalysis(request, userId),
    ).rejects.toMatchObject({
      statusCode: 502,
      message: "AI service returned an invalid structured response",
      details: { analysisId },
    });
    expect(updateAnalysis).toHaveBeenCalledWith({
      where: { id: analysisId },
      data: { status: "FAILED" },
    });
  });

  it("uses the mock implementation when no API key is configured", () => {
    expect(createAIService(undefined)).toBeInstanceOf(MockAIService);
  });
});
