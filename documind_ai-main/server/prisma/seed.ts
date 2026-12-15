import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const sampleDocumentIds = [
  "00000000-0000-4000-8000-000000000001",
  "00000000-0000-4000-8000-000000000002",
] as const;
const sampleAnalysisId = "00000000-0000-4000-8000-000000000003";
const seedOwnerId = "00000000-0000-4000-8000-000000000099";

async function main(): Promise<void> {
  const seedOwner = await prisma.user.upsert({
    where: { email: "legacy-data-owner@invalid.local" },
    update: {},
    create: {
      id: seedOwnerId,
      name: "Legacy data owner",
      email: "legacy-data-owner@invalid.local",
      passwordHash: "!disabled-migration-account!",
    },
  });

  const firstDocument = await prisma.document.upsert({
    where: { id: sampleDocumentIds[0] },
    update: {},
    create: {
      id: sampleDocumentIds[0],
      userId: seedOwner.id,
      originalName: "synthetic-project-overview.txt",
      storedName: "synthetic-project-overview.txt",
      mimeType: "text/plain",
      fileSize: 64,
      extractedText: "Synthetic sample: a fictional project overview for demonstration.",
      extractionStatus: "COMPLETED",
    },
  });

  const secondDocument = await prisma.document.upsert({
    where: { id: sampleDocumentIds[1] },
    update: {},
    create: {
      id: sampleDocumentIds[1],
      userId: seedOwner.id,
      originalName: "synthetic-review-notes.txt",
      storedName: "synthetic-review-notes.txt",
      mimeType: "text/plain",
      fileSize: 59,
      extractedText: "Synthetic sample: fictional review notes for demonstration.",
      extractionStatus: "COMPLETED",
    },
  });

  const analysisSummary =
    "The synthetic documents describe a fictional project and its review.";
  const analysisResult = {
    summary: analysisSummary,
    summaryProvenance: "ai_generated_interpretation",
    findings: [],
    missingInformation: [],
    keyInformation: [firstDocument, secondDocument].map((document) => ({
      documentId: document.id,
      documentName: document.originalName,
      text: document.extractedText ?? "",
      sourceExcerpt: document.extractedText ?? "",
      provenance: "extracted_fact",
    })),
  };
  const analysis = await prisma.analysis.upsert({
    where: { id: sampleAnalysisId },
    update: {
      status: "COMPLETED",
      summary: analysisSummary,
      result: analysisResult,
    },
    create: {
      id: sampleAnalysisId,
      userId: seedOwner.id,
      instruction: "Summarize the fictional project documents.",
      status: "COMPLETED",
      summary: analysisSummary,
      result: analysisResult,
    },
  });

  await Promise.all(
    [firstDocument, secondDocument].map((document) =>
      prisma.analysisDocument.upsert({
        where: {
          analysisId_documentId: {
            analysisId: analysis.id,
            documentId: document.id,
          },
        },
        update: {},
        create: {
          id:
            document.id === firstDocument.id
              ? "00000000-0000-4000-8000-000000000004"
              : "00000000-0000-4000-8000-000000000005",
          analysisId: analysis.id,
          documentId: document.id,
        },
      }),
    ),
  );
}

main()
  .catch((error: unknown) => {
    console.error("Prisma seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
