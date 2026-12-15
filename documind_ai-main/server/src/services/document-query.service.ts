import type { Prisma } from "@prisma/client";
import { prisma } from "../config/database.js";
import { NotFoundError } from "../errors/not-found-error.js";
import type { PaginationMetadata } from "../types/api.js";
import type { DocumentMetadataResponse } from "../types/document.js";
import type { PaginationQuery } from "../validation/pagination.validation.js";

const documentSelect = {
  id: true,
  originalName: true,
  storedName: true,
  mimeType: true,
  fileSize: true,
  extractionStatus: true,
  createdAt: true,
} satisfies Prisma.DocumentSelect;

const getPaginationMetadata = (
  pagination: PaginationQuery,
  total: number,
): PaginationMetadata => ({
  ...pagination,
  total,
  totalPages: Math.ceil(total / pagination.limit),
});

const toDocumentMetadata = (
  document: Prisma.DocumentGetPayload<{ select: typeof documentSelect }>,
): DocumentMetadataResponse => ({
  ...document,
  createdAt: document.createdAt.toISOString(),
});

export class DocumentQueryService {
  async getAll(
    pagination: PaginationQuery,
    userId: string,
  ): Promise<{ data: DocumentMetadataResponse[]; pagination: PaginationMetadata }> {
    const [total, documents] = await prisma.$transaction([
      prisma.document.count({ where: { userId } }),
      prisma.document.findMany({
        where: { userId },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: documentSelect,
      }),
    ]);

    return {
      data: documents.map(toDocumentMetadata),
      pagination: getPaginationMetadata(pagination, total),
    };
  }

  async getById(id: string, userId: string): Promise<DocumentMetadataResponse> {
    const document = await prisma.document.findUnique({
      where: { id, userId },
      select: documentSelect,
    });

    if (!document) {
      throw new NotFoundError("Document not found", { id });
    }

    return toDocumentMetadata(document);
  }
}
