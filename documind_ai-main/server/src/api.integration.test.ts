import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import { basename, resolve } from "node:path";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  process.env.MAX_UPLOAD_FILE_SIZE_BYTES = "256";

  return {
    authSessions: {
      findUnique: vi.fn(),
    },
    documents: {
      create: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
    },
    analyses: {
      create: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
    },
    transaction: vi.fn(),
    aiService: {
      analyzeDocument: vi.fn(),
      compareDocuments: vi.fn(),
    },
  };
});

vi.mock("./config/database.js", () => ({
  prisma: {
    authSession: mocks.authSessions,
    document: mocks.documents,
    analysis: mocks.analyses,
    $transaction: mocks.transaction,
  },
}));

vi.mock("./services/ai/ai-service.factory.js", () => ({
  createAIService: () => mocks.aiService,
}));

import { app } from "./app.js";
import { uploadDirectory } from "./middleware/document-upload.middleware.js";

interface StoredDocument {
  id: string;
  userId: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  fileSize: number;
  extractedText: string | null;
  extractionStatus: string;
  createdAt: Date;
}

interface StoredAnalysis {
  id: string;
  userId: string;
  instruction: string;
  status: string;
  summary: string | null;
  result: unknown;
  documentIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

interface UploadedFileInput {
  filename: string;
  content: Buffer;
  contentType: string;
}

interface DocumentCreateArgs {
  data: Pick<
    StoredDocument,
    "userId" | "originalName" | "storedName" | "mimeType" | "fileSize"
  >;
}

interface DocumentUpdateArgs {
  where: { id: string };
  data: Partial<Pick<StoredDocument, "extractionStatus" | "extractedText">>;
}

interface DocumentFindManyArgs {
  where?: { id?: { in: string[] }; userId?: string };
  skip?: number;
  take?: number;
}

interface AnalysisCreateArgs {
  data: {
    userId: string;
    instruction: string;
    status: string;
    documents: {
      create: Array<{ document: { connect: { id: string } } }>;
    };
  };
}

interface AnalysisUpdateArgs {
  where: { id: string };
  data: {
    status?: string;
    summary?: string | null;
    result?: unknown;
  };
}

interface MockDocumentContext {
  id: string;
  originalName: string;
  extractedText: string;
}

interface MockDocumentAnalysis {
  documentId: string;
  documentName: string;
  facts: Array<{ label: string; extractedValue: string; sourceExcerpt: string }>;
  keyInformation: Array<{ text: string; sourceExcerpt: string }>;
}

const documentStore = new Map<string, StoredDocument>();
const analysisStore = new Map<string, StoredAnalysis>();
const uploadedPaths: string[] = [];
const testUserId = "00000000-0000-4000-8000-000000000010";
const testAccessToken = "integration-test-token";

const attachFiles = async (files: UploadedFileInput[]) => {
  let uploadRequest = request(app)
    .post("/api/documents/upload")
    .set("Authorization", `Bearer ${testAccessToken}`);

  for (const file of files) {
    uploadRequest = uploadRequest.attach("files", file.content, {
      filename: file.filename,
      contentType: file.contentType,
    });
  }

  const response = await uploadRequest;

  if (response.status === 201) {
    const uploadedDocuments = response.body.data as Array<{ storedName: string }>;

    for (const document of uploadedDocuments) {
      if (basename(document.storedName) !== document.storedName) {
        throw new Error("Upload response contained an unsafe stored filename");
      }

      uploadedPaths.push(resolve(uploadDirectory, document.storedName));
    }
  }

  return response;
};

const uploadTextDocument = async (filename: string, text: string) => {
  const response = await attachFiles([
    {
      filename,
      content: Buffer.from(text, "utf8"),
      contentType: "text/plain",
    },
  ]);

  expect(response.status).toBe(201);
  return response.body.data[0] as {
    id: string;
    originalName: string;
    storedName: string;
    extractedText: string;
    extractionStatus: string;
  };
};

const connectAnalysisDocuments = (analysis: StoredAnalysis) =>
  analysis.documentIds.map((id) => {
    const document = documentStore.get(id);
    if (!document) {
      throw new Error(`Missing in-memory document ${id}`);
    }

    return {
      document: {
        id: document.id,
        originalName: document.originalName,
        mimeType: document.mimeType,
        fileSize: document.fileSize,
      },
    };
  });

beforeEach(() => {
  documentStore.clear();
  analysisStore.clear();
  uploadedPaths.length = 0;

  Object.values(mocks.documents).forEach((mock) => mock.mockReset());
  Object.values(mocks.analyses).forEach((mock) => mock.mockReset());
  mocks.transaction.mockReset();
  mocks.authSessions.findUnique.mockReset();
  mocks.authSessions.findUnique.mockResolvedValue({
    id: "00000000-0000-4000-8000-000000000011",
    userId: testUserId,
    expiresAt: new Date(Date.now() + 60_000),
    revokedAt: null,
    user: { name: "Test User", email: "test@example.com" },
  });
  mocks.aiService.analyzeDocument.mockReset();
  mocks.aiService.compareDocuments.mockReset();

  mocks.documents.create.mockImplementation(async ({ data }: DocumentCreateArgs) => {
    const document: StoredDocument = {
      ...data,
      id: randomUUID(),
      extractedText: null,
      extractionStatus: "PENDING",
      createdAt: new Date(),
    };
    documentStore.set(document.id, document);
    return document;
  });

  mocks.documents.update.mockImplementation(async ({ where, data }: DocumentUpdateArgs) => {
    const document = documentStore.get(where.id);
    if (!document) {
      throw new Error("Document not found in isolated test store");
    }

    const updatedDocument = { ...document, ...data };
    documentStore.set(updatedDocument.id, updatedDocument);
    return updatedDocument;
  });

  mocks.documents.findMany.mockImplementation(async (args: DocumentFindManyArgs) => {
    let documents = [...documentStore.values()];

    if (args.where?.userId) {
      documents = documents.filter((document) => document.userId === args.where?.userId);
    }

    if (args.where?.id?.in) {
      const requestedIds = new Set(args.where.id.in);
      documents = documents.filter((document) => requestedIds.has(document.id));
    }

    documents.sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime());

    if (args.skip !== undefined || args.take !== undefined) {
      const start = args.skip ?? 0;
      documents = documents.slice(start, args.take === undefined ? undefined : start + args.take);
    }

    return documents;
  });

  mocks.documents.findUnique.mockImplementation(
    async ({ where }: { where: { id: string; userId?: string } }) => {
      const document = documentStore.get(where.id);
      return document && (!where.userId || document.userId === where.userId)
        ? document
        : null;
    },
  );
  mocks.documents.count.mockImplementation(
    async ({ where }: { where?: { userId?: string } } = {}) =>
      [...documentStore.values()].filter(
        (document) => !where?.userId || document.userId === where.userId,
      ).length,
  );

  mocks.analyses.create.mockImplementation(async ({ data }: AnalysisCreateArgs) => {
    const now = new Date();
    const analysis: StoredAnalysis = {
      id: randomUUID(),
      userId: data.userId,
      instruction: data.instruction,
      status: data.status,
      summary: null,
      result: {},
      documentIds: data.documents.create.map(({ document }) => document.connect.id),
      createdAt: now,
      updatedAt: now,
    };
    analysisStore.set(analysis.id, analysis);
    return analysis;
  });

  mocks.analyses.update.mockImplementation(async ({ where, data }: AnalysisUpdateArgs) => {
    const analysis = analysisStore.get(where.id);
    if (!analysis) {
      throw new Error("Analysis not found in isolated test store");
    }

    const updatedAnalysis = {
      ...analysis,
      ...data,
      updatedAt: new Date(),
    };
    analysisStore.set(updatedAnalysis.id, updatedAnalysis);
    return updatedAnalysis;
  });

  mocks.analyses.findMany.mockImplementation(async ({
    where,
    skip,
    take,
  }: {
    where?: { userId?: string; status?: { in: string[] } };
    skip?: number;
    take?: number;
  }) =>
    [...analysisStore.values()]
      .filter((analysis) => !where?.userId || analysis.userId === where.userId)
      .filter(
        (analysis) =>
          !where?.status || where.status.in.includes(analysis.status),
      )
      .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime())
      .slice(skip ?? 0, take === undefined ? undefined : (skip ?? 0) + take)
      .map((analysis) => ({
        ...analysis,
        documents: connectAnalysisDocuments(analysis),
      })),
  );
  mocks.analyses.findUnique.mockImplementation(
    async ({ where }: { where: { id: string; userId?: string } }) => {
      const analysis = analysisStore.get(where.id);
      return analysis && (!where.userId || analysis.userId === where.userId)
        ? { ...analysis, documents: connectAnalysisDocuments(analysis) }
        : null;
    },
  );
  mocks.analyses.count.mockImplementation(
    async ({
      where,
    }: { where?: { userId?: string; status?: { in: string[] } } } = {}) =>
      [...analysisStore.values()].filter(
        (analysis) =>
          (!where?.userId || analysis.userId === where.userId) &&
          (!where?.status || where.status.in.includes(analysis.status)),
      ).length,
  );
  mocks.transaction.mockImplementation(
    async (operations: Array<Promise<unknown>>) => Promise.all(operations),
  );

  mocks.aiService.analyzeDocument.mockImplementation(
    async ({
      document,
    }: {
      instruction: string;
      document: MockDocumentContext;
    }): Promise<MockDocumentAnalysis> => {
      const lines = document.extractedText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      const facts = lines.flatMap((line) => {
        const match = /^([^:]+):\s*(.+)$/.exec(line);
        const label = match?.[1]?.trim();
        const extractedValue = match?.[2]?.trim();
        return label && extractedValue
          ? [{ label, extractedValue, sourceExcerpt: line }]
          : [];
      });

      return {
        documentId: document.id,
        documentName: document.originalName,
        facts,
        keyInformation: lines.slice(0, 3).map((line) => ({
          text: line,
          sourceExcerpt: line,
        })),
      };
    },
  );

  mocks.aiService.compareDocuments.mockImplementation(
    async ({
      documents,
    }: {
      instruction: string;
      documents: MockDocumentAnalysis[];
    }) => {
      const revenueSources = documents.flatMap((document) =>
        document.facts
          .filter((fact) => fact.label.toLowerCase() === "revenue")
          .map((fact) => ({
            documentId: document.documentId,
            documentName: document.documentName,
            extractedValue: fact.extractedValue,
            sourceExcerpt: fact.sourceExcerpt,
          })),
      );
      const hasRevenueMismatch =
        new Set(revenueSources.map((source) => source.extractedValue)).size > 1;

      return {
        summary: hasRevenueMismatch
          ? "Synthetic documents report different revenue values."
          : "Synthetic documents were analyzed.",
        findings: hasRevenueMismatch
          ? [
              {
                title: "Revenue mismatch",
                description: "The documents report different extracted revenue values.",
                category: "discrepancy",
                severity: "high",
                sources: revenueSources,
              },
            ]
          : [],
        missingInformation: [],
      };
    },
  );
});

afterEach(async () => {
  await Promise.all(uploadedPaths.map((filePath) => rm(filePath, { force: true })));
});

describe("API integration with isolated Prisma and AI mocks", () => {
  it("returns a successful health-check response", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: { status: "ok" },
    });
  });

  it("uploads multiple valid documents and returns stored metadata", async () => {
    const response = await attachFiles([
      {
        filename: "synthetic-a.txt",
        content: Buffer.from("Revenue: 500000\nReport A", "utf8"),
        contentType: "text/plain",
      },
      {
        filename: "synthetic-b.txt",
        content: Buffer.from("Revenue: 450000\nReport B", "utf8"),
        contentType: "text/plain",
      },
    ]);

    expect(response.status).toBe(201);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0]).toMatchObject({
      originalName: "synthetic-a.txt",
      extractionStatus: "COMPLETED",
      extractedText: "Revenue: 500000\nReport A",
    });
    expect(response.body.data[1]).toMatchObject({
      originalName: "synthetic-b.txt",
      extractionStatus: "COMPLETED",
      extractedText: "Revenue: 450000\nReport B",
    });
  });

  it("rejects unsupported file formats", async () => {
    const response = await attachFiles([
      {
        filename: "synthetic.exe",
        content: Buffer.from("not executable", "utf8"),
        contentType: "application/octet-stream",
      },
    ]);

    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/Unsupported file type/);
    expect(documentStore.size).toBe(0);
  });

  it("rejects files larger than the configured maximum", async () => {
    const response = await attachFiles([
      {
        filename: "oversized.txt",
        content: Buffer.alloc(257, 0x61),
        contentType: "text/plain",
      },
    ]);

    expect(response.status).toBe(413);
    expect(response.body.error.message).toMatch(/maximum allowed size/);
    expect(documentStore.size).toBe(0);
  });

  it("extracts TXT document text", async () => {
    const document = await uploadTextDocument(
      "synthetic-note.txt",
      "A synthetic note for extraction.",
    );

    expect(document.extractedText).toBe("A synthetic note for extraction.");
    expect(document.extractionStatus).toBe("COMPLETED");
  });

  it("lists and retrieves uploaded document metadata", async () => {
    const document = await uploadTextDocument("metadata-report.txt", "Status: Ready");
    const listResponse = await request(app)
      .get("/api/documents?page=1&limit=1")
      .set("Authorization", `Bearer ${testAccessToken}`);
    const detailResponse = await request(app)
      .get(`/api/documents/${document.id}`)
      .set("Authorization", `Bearer ${testAccessToken}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toMatchObject({
      success: true,
      pagination: { page: 1, limit: 1, total: 1, totalPages: 1 },
      data: [
        {
          id: document.id,
          originalName: "metadata-report.txt",
          extractionStatus: "COMPLETED",
        },
      ],
    });
    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.data).toMatchObject({
      id: document.id,
      originalName: "metadata-report.txt",
      extractionStatus: "COMPLETED",
    });
  });

  it("parses CSV rows into structured extracted text", async () => {
    const response = await attachFiles([
      {
        filename: "synthetic-values.csv",
        content: Buffer.from("name,revenue\nExample,500000\n", "utf8"),
        contentType: "text/csv",
      },
    ]);

    expect(response.status).toBe(201);
    expect(response.body.data[0]).toMatchObject({
      extractionStatus: "COMPLETED",
      extractionMetadata: { extractor: "csv-parse", rowCount: 1 },
    });
    expect(response.body.data[0].extractedText).toContain('"revenue": "500000"');
  });

  it("rejects malformed document IDs and reports unknown valid IDs", async () => {
    const malformedResponse = await request(app)
      .post("/api/analysis")
      .set("Authorization", `Bearer ${testAccessToken}`)
      .send({
        documentIds: ["not-a-uuid"],
        instruction: "Compare the documents.",
      });
    const missingResponse = await request(app)
      .post("/api/analysis")
      .set("Authorization", `Bearer ${testAccessToken}`)
      .send({
        documentIds: ["00000000-0000-4000-8000-000000000099"],
        instruction: "Compare the documents.",
      });

    expect(malformedResponse.status).toBe(400);
    expect(missingResponse.status).toBe(404);
    expect(missingResponse.body.error.details.missingDocumentIds).toEqual([
      "00000000-0000-4000-8000-000000000099",
    ]);
  });

  it("accepts valid analysis instructions and uses the mocked AI service", async () => {
    const document = await uploadTextDocument("single-report.txt", "Status: Ready");
    const response = await request(app)
      .post("/api/analysis")
      .set("Authorization", `Bearer ${testAccessToken}`)
      .send({
        documentIds: [document.id],
        instruction: "Summarize this synthetic report.",
      });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      instruction: "Summarize this synthetic report.",
      status: "COMPLETED",
      findings: [],
    });
    expect(mocks.aiService.analyzeDocument).toHaveBeenCalledOnce();
    expect(mocks.aiService.compareDocuments).toHaveBeenCalledOnce();
  });

  it("returns source references for cross-document findings", async () => {
    const uploadResponse = await attachFiles([
      {
        filename: "company-a.txt",
        content: Buffer.from("Revenue: 500000", "utf8"),
        contentType: "text/plain",
      },
      {
        filename: "company-b.txt",
        content: Buffer.from("Revenue: 450000", "utf8"),
        contentType: "text/plain",
      },
    ]);
    const documentIds = (uploadResponse.body.data as Array<{ id: string }>).map(
      (document) => document.id,
    );
    const response = await request(app)
      .post("/api/analysis")
      .set("Authorization", `Bearer ${testAccessToken}`)
      .send({
        documentIds,
        instruction: "Compare revenue values in the synthetic reports.",
      });

    expect(response.status).toBe(201);
    expect(response.body.data.findings[0].sources).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          documentId: documentIds[0],
          documentName: "company-a.txt",
          extractedValue: "500000",
          provenance: "extracted_fact",
        }),
        expect.objectContaining({
          documentId: documentIds[1],
          documentName: "company-b.txt",
          extractedValue: "450000",
          provenance: "extracted_fact",
        }),
      ]),
    );
    expect(mocks.aiService.analyzeDocument).toHaveBeenCalledTimes(2);
  });

  it("retrieves the persisted structured analysis and source references", async () => {
    const first = await uploadTextDocument("report-one.txt", "Revenue: 500000");
    const second = await uploadTextDocument("report-two.txt", "Revenue: 450000");
    const createResponse = await request(app)
      .post("/api/analysis")
      .set("Authorization", `Bearer ${testAccessToken}`)
      .send({
        documentIds: [first.id, second.id],
        instruction: "Compare the synthetic revenue values.",
      });
    const analysisId = createResponse.body.data.id as string;
    const historyResponse = await request(app)
      .get("/api/analysis?page=1&limit=10")
      .set("Authorization", `Bearer ${testAccessToken}`);
    const response = await request(app)
      .get(`/api/analysis/${analysisId}`)
      .set("Authorization", `Bearer ${testAccessToken}`);

    expect(createResponse.status).toBe(201);
    expect(historyResponse.status).toBe(200);
    expect(historyResponse.body).toMatchObject({
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      data: [
        {
          id: analysisId,
          documentCount: 2,
          documents: expect.arrayContaining([
            expect.objectContaining({ originalName: "report-one.txt" }),
            expect.objectContaining({ originalName: "report-two.txt" }),
          ]),
        },
      ],
    });
    expect(response.status).toBe(200);
    expect(response.body.data.result.findings[0].sources).toHaveLength(2);
    expect(response.body.data.documents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: first.id, originalName: "report-one.txt" }),
        expect.objectContaining({ id: second.id, originalName: "report-two.txt" }),
      ]),
    );
  });

  it("does not expose documents or analyses to another authenticated user", async () => {
    const document = await uploadTextDocument("private-report.txt", "Status: confidential");
    const analysisResponse = await request(app)
      .post("/api/analysis")
      .set("Authorization", `Bearer ${testAccessToken}`)
      .send({
        documentIds: [document.id],
        instruction: "Summarize this synthetic report.",
      });

    expect(analysisResponse.status).toBe(201);
    const otherUserId = "00000000-0000-4000-8000-000000000012";
    mocks.authSessions.findUnique.mockResolvedValue({
      id: "00000000-0000-4000-8000-000000000013",
      userId: otherUserId,
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      user: { name: "Other User", email: "other@example.com" },
    });

    const documentResponse = await request(app)
      .get(`/api/documents/${document.id}`)
      .set("Authorization", `Bearer ${testAccessToken}`);
    const analysisDetailResponse = await request(app)
      .get(`/api/analysis/${analysisResponse.body.data.id}`)
      .set("Authorization", `Bearer ${testAccessToken}`);
    const historyResponse = await request(app)
      .get("/api/analysis")
      .set("Authorization", `Bearer ${testAccessToken}`);

    expect(documentResponse.status).toBe(404);
    expect(analysisDetailResponse.status).toBe(404);
    expect(historyResponse.body.pagination.total).toBe(0);
  });

  it("counts all pending analyses and returns pending rows for the signed-in user", async () => {
    const now = Date.now();
    const pendingId = "00000000-0000-4000-8000-000000000020";
    const processingId = "00000000-0000-4000-8000-000000000021";
    const otherUserPendingId = "00000000-0000-4000-8000-000000000022";
    const completedId = "00000000-0000-4000-8000-000000000023";
    const addAnalysis = (
      id: string,
      ownerId: string,
      status: string,
      createdAt: Date,
    ) => {
      analysisStore.set(id, {
        id,
        userId: ownerId,
        instruction: `Synthetic ${status.toLowerCase()} analysis`,
        status,
        summary: null,
        result: {},
        documentIds: [],
        createdAt,
        updatedAt: createdAt,
      });
    };

    addAnalysis(pendingId, testUserId, "PENDING", new Date(now - 1_000));
    addAnalysis(processingId, testUserId, "PROCESSING", new Date(now - 2_000));
    addAnalysis(otherUserPendingId, "00000000-0000-4000-8000-000000000012", "PENDING", new Date(now));
    addAnalysis(completedId, testUserId, "COMPLETED", new Date(now));

    const response = await request(app)
      .get("/api/analysis/pending?page=1&limit=1")
      .set("Authorization", `Bearer ${testAccessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.pagination).toMatchObject({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2,
    });
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toMatchObject({
      id: pendingId,
      status: "PENDING",
    });
  });
});
