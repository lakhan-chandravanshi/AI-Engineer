import { z } from "zod";

const sourceSchema = z.object({
  documentId: z.string().uuid(),
  documentName: z.string().min(1),
  extractedValue: z.string().min(1),
  sourceExcerpt: z.string().min(1),
}).strict();

export const perDocumentAnalysisSchema = z
  .object({
    documentId: z.string().uuid(),
    documentName: z.string().min(1),
    facts: z.array(
      z.object({
        label: z.string().min(1),
        extractedValue: z.string().min(1),
        sourceExcerpt: z.string().min(1),
      }).strict(),
    ),
    keyInformation: z.array(
      z.object({
        text: z.string().min(1),
        sourceExcerpt: z.string().min(1),
      }).strict(),
    ),
  })
  .strict();

export type PerDocumentAnalysis = z.infer<typeof perDocumentAnalysisSchema>;

export const comparisonResultSchema = z
  .object({
    summary: z.string().min(1),
    findings: z.array(
      z.object({
        title: z.string().min(1),
        description: z.string().min(1),
        category: z.enum(["discrepancy", "agreement", "trend", "other"]),
        severity: z.enum(["low", "medium", "high"]),
        sources: z.array(sourceSchema).min(2),
      }).strict(),
    ),
    missingInformation: z.array(z.string()),
  })
  .strict();

const findingSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.enum(["discrepancy", "agreement", "trend", "other"]),
  severity: z.enum(["low", "medium", "high"]),
  provenance: z.literal("ai_generated_interpretation"),
  sources: z.array(
    sourceSchema.extend({ provenance: z.literal("extracted_fact") }),
  ).min(2),
}).strict();

export const analysisResultSchema = z
  .object({
    summary: z.string().min(1),
    summaryProvenance: z.literal("ai_generated_interpretation"),
    findings: z.array(findingSchema),
    missingInformation: z.array(
      z.object({
        item: z.string().min(1),
        provenance: z.literal("ai_generated_interpretation"),
      }).strict(),
    ),
    keyInformation: z.array(
      z.object({
        documentId: z.string().uuid(),
        documentName: z.string().min(1),
        text: z.string().min(1),
        sourceExcerpt: z.string().min(1),
        provenance: z.literal("extracted_fact"),
      }).strict(),
    ),
  })
  .strict();

export type AnalysisResult = z.infer<typeof analysisResultSchema>;
