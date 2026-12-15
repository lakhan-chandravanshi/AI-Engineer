import type { Prisma } from "@prisma/client";
import { prisma } from "../config/database.js";
import { AnalysisError } from "../errors/analysis-error.js";
import type { AnalysisDetailResponse, AnalysisHistoryItem } from "../types/analysis.js";
import type { PaginationMetadata } from "../types/api.js";
import { analysisResultSchema } from "./ai/analysis.schemas.js";
import type { PaginationQuery } from "../validation/pagination.validation.js";

const historySelect = {
  id: true,
  instruction: true,
  status: true,
  summary: true,
  createdAt: true,
  updatedAt: true,
  documents: {
    select: {
      document: {
        select: {
          id: true,
          originalName: true,
        },
      },
    },
  },
} satisfies Prisma.AnalysisSelect;

const detailSelect = {
  id: true,
  instruction: true,
  status: true,
  summary: true,
  result: true,
  createdAt: true,
  updatedAt: true,
  documents: {
    select: {
      document: {
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          fileSize: true,
        },
      },
    },
  },
} satisfies Prisma.AnalysisSelect;

const getPaginationMetadata = (
  pagination: PaginationQuery,
  total: number,
): PaginationMetadata => ({
  ...pagination,
  total,
  totalPages: Math.ceil(total / pagination.limit),
});

const toHistoryItem = (
  analysis: Prisma.AnalysisGetPayload<{ select: typeof historySelect }>,
): AnalysisHistoryItem => {
  const documents = analysis.documents.map(({ document }) => document);

  return {
    id: analysis.id,
    instruction: analysis.instruction,
    status: analysis.status,
    summary: analysis.summary,
    createdAt: analysis.createdAt.toISOString(),
    updatedAt: analysis.updatedAt.toISOString(),
    documents,
    documentCount: documents.length,
  };
};

export class AnalysisQueryService {
  async getHistory(
    pagination: PaginationQuery,
    userId: string,
  ): Promise<{ data: AnalysisHistoryItem[]; pagination: PaginationMetadata }> {
    const [total, analyses] = await prisma.$transaction([
      prisma.analysis.count({ where: { userId } }),
      prisma.analysis.findMany({
        where: { userId },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: historySelect,
      }),
    ]);

    return {
      data: analyses.map(toHistoryItem),
      pagination: getPaginationMetadata(pagination, total),
    };
  }

  async getPending(
    pagination: PaginationQuery,
    userId: string,
  ): Promise<{ data: AnalysisHistoryItem[]; pagination: PaginationMetadata }> {
    const where: Prisma.AnalysisWhereInput = {
      userId,
      status: { in: ["PENDING", "PROCESSING"] },
    };
    const [total, analyses] = await prisma.$transaction([
      prisma.analysis.count({ where }),
      prisma.analysis.findMany({
        where,
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: historySelect,
      }),
    ]);

    return {
      data: analyses.map(toHistoryItem),
      pagination: getPaginationMetadata(pagination, total),
    };
  }

  async getById(id: string, userId: string): Promise<AnalysisDetailResponse> {
    const analysis = await prisma.analysis.findUnique({
      where: { id, userId },
      select: detailSelect,
    });

    if (!analysis) {
      throw new AnalysisError("Analysis not found", 404, { id });
    }

    let result: AnalysisDetailResponse["result"] = null;

    if (analysis.status === "COMPLETED") {
      const parsedResult = analysisResultSchema.safeParse(analysis.result);

      if (!parsedResult.success) {
        throw new AnalysisError("Stored analysis result is invalid", 500, {
          id,
        });
      }

      result = parsedResult.data;
    }

    return {
      id: analysis.id,
      instruction: analysis.instruction,
      status: analysis.status,
      summary: analysis.summary,
      result,
      documents: analysis.documents.map(({ document }) => document),
      createdAt: analysis.createdAt.toISOString(),
      updatedAt: analysis.updatedAt.toISOString(),
    };
  }
}
