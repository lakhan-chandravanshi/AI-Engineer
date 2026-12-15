import type { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { prisma } from "../config/database.js";
import { AnalysisError } from "../errors/analysis-error.js";
import type { AnalysisResponse } from "../types/analysis.js";
import type { CreateAnalysisRequest } from "../validation/analysis.validation.js";
import {
  analysisResultSchema,
  comparisonResultSchema,
  perDocumentAnalysisSchema,
  type PerDocumentAnalysis,
} from "./ai/analysis.schemas.js";
import { createAIService } from "./ai/ai-service.factory.js";
import type { AIService } from "./ai/ai-service.js";

const analysisDocumentSelect = {
  id: true,
  originalName: true,
  mimeType: true,
  extractionStatus: true,
  extractedText: true,
} satisfies Prisma.DocumentSelect;

type AnalysisDocument = Prisma.DocumentGetPayload<{
  select: typeof analysisDocumentSelect;
}>;

type ReadyAnalysisDocument = AnalysisDocument & { extractedText: string };

const isDocumentReady = (
  document: AnalysisDocument,
): document is ReadyAnalysisDocument =>
  document.extractionStatus === "COMPLETED" &&
  document.extractedText !== null &&
  document.extractedText.trim().length > 0;

const validateDocumentAnalysis = (
  document: AnalysisDocument,
  analysis: PerDocumentAnalysis,
): void => {
  if (
    analysis.documentId !== document.id ||
    analysis.documentName !== document.originalName ||
    document.extractedText === null
  ) {
    throw new Error("AI response contains an invalid document reference");
  }

  const extractedText = document.extractedText;

  for (const fact of analysis.facts) {
    if (
      !extractedText.includes(fact.sourceExcerpt) ||
      !fact.sourceExcerpt.includes(fact.extractedValue)
    ) {
      throw new Error("AI response contains an invalid fact citation");
    }
  }

  for (const information of analysis.keyInformation) {
    if (
      !extractedText.includes(information.sourceExcerpt) ||
      !information.sourceExcerpt.includes(information.text)
    ) {
      throw new Error("AI response contains an invalid key-information citation");
    }
  }
};

const validateFindingSources = (
  analysisDocumentById: Map<string, AnalysisDocument>,
  findings: ReturnType<typeof comparisonResultSchema.parse>["findings"],
): void => {
  for (const finding of findings) {
    for (const source of finding.sources) {
      const document = analysisDocumentById.get(source.documentId);

      if (
        !document ||
        document.originalName !== source.documentName ||
        document.extractedText === null ||
        !document.extractedText.includes(source.sourceExcerpt) ||
        !source.sourceExcerpt.includes(source.extractedValue)
      ) {
        throw new Error("AI response contains an invalid finding source");
      }
    }
  }
};

export class AnalysisService {
  constructor(private readonly aiService: AIService = createAIService()) {}

  async createAnalysis({
    documentIds,
    instruction,
  }: CreateAnalysisRequest, userId: string): Promise<AnalysisResponse> {
    const foundDocuments = await prisma.document.findMany({
      where: { id: { in: documentIds }, userId },
      select: analysisDocumentSelect,
    });
    const foundDocumentIds = new Set(foundDocuments.map((document) => document.id));
    const missingDocumentIds = documentIds.filter((id) => !foundDocumentIds.has(id));

    if (missingDocumentIds.length > 0) {
      throw new AnalysisError("One or more documents were not found", 404, {
        missingDocumentIds,
      });
    }

    const documentsById = new Map(
      foundDocuments.map((document) => [document.id, document]),
    );
    const documents: AnalysisDocument[] = [];

    for (const id of documentIds) {
      const document = documentsById.get(id);

      if (document === undefined) {
        throw new AnalysisError("One or more documents were not found", 404, {
          missingDocumentIds: [id],
        });
      }

      documents.push(document);
    }

    const unavailableDocuments = documents
      .filter((document) => !isDocumentReady(document))
      .map((document) => ({ id: document.id, name: document.originalName }));

    if (unavailableDocuments.length > 0) {
      throw new AnalysisError(
        "All documents must finish text extraction before analysis",
        409,
        { documents: unavailableDocuments },
      );
    }

    const readyDocuments = documents.filter(isDocumentReady);
    const pendingAnalysis = await prisma.analysis.create({
      data: {
        userId,
        instruction,
        status: "PROCESSING",
        documents: {
          create: readyDocuments.map((document) => ({
            document: { connect: { id: document.id } },
          })),
        },
      },
      select: { id: true, createdAt: true },
    });

    let result: ReturnType<typeof analysisResultSchema.parse>;

    try {
      const perDocumentAnalyses: PerDocumentAnalysis[] = [];

      for (const document of readyDocuments) {
        const documentAnalysis = perDocumentAnalysisSchema.parse(
          await this.aiService.analyzeDocument({
            instruction,
            document: {
              id: document.id,
              originalName: document.originalName,
              extractedText: document.extractedText,
            },
          }),
        );

        validateDocumentAnalysis(document, documentAnalysis);
        perDocumentAnalyses.push(documentAnalysis);
      }

      const comparison = comparisonResultSchema.parse(
        await this.aiService.compareDocuments({
          instruction,
          documents: perDocumentAnalyses,
        }),
      );

      validateFindingSources(
        new Map(readyDocuments.map((document) => [document.id, document])),
        comparison.findings,
      );

      result = analysisResultSchema.parse({
        summary: comparison.summary,
        summaryProvenance: "ai_generated_interpretation",
        findings: comparison.findings.map((finding) => ({
          ...finding,
          provenance: "ai_generated_interpretation",
          sources: finding.sources.map((source) => ({
            ...source,
            provenance: "extracted_fact",
          })),
        })),
        missingInformation: comparison.missingInformation.map((item) => ({
          item,
          provenance: "ai_generated_interpretation",
        })),
        keyInformation: perDocumentAnalyses.flatMap((document) =>
          document.keyInformation.map((information) => ({
            documentId: document.documentId,
            documentName: document.documentName,
            ...information,
            provenance: "extracted_fact",
          })),
        ),
      });
    } catch (error) {
      console.error("Document analysis failed:", {
        analysisId: pendingAnalysis.id,
        error,
      });

      await prisma.analysis.update({
        where: { id: pendingAnalysis.id },
        data: { status: "FAILED" },
      });

      throw new AnalysisError(
        error instanceof ZodError
          ? "AI service returned an invalid structured response"
          : "AI service failed to complete the analysis",
        502,
        { analysisId: pendingAnalysis.id },
      );
    }

    const completedAnalysis = await prisma.analysis.update({
      where: { id: pendingAnalysis.id },
      data: {
        status: "COMPLETED",
        summary: result.summary,
        result: JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue,
      },
      select: {
        id: true,
        instruction: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      ...result,
      id: completedAnalysis.id,
      instruction: completedAnalysis.instruction,
      status: completedAnalysis.status,
      createdAt: completedAnalysis.createdAt.toISOString(),
      updatedAt: completedAnalysis.updatedAt.toISOString(),
    };
  }
}
