import { z } from "zod";

export const createAnalysisSchema = z
  .object({
    documentIds: z
      .array(z.string().uuid())
      .min(1)
      .refine((documentIds) => new Set(documentIds).size === documentIds.length, {
        message: "Document IDs must be unique",
      }),
    instruction: z.string().trim().min(1).max(10_000),
  })
  .strict();

export type CreateAnalysisRequest = z.infer<typeof createAnalysisSchema>;
