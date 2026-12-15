import { z } from "zod";

export const paginationQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  })
  .strict();

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const parsePaginationQuery = (query: unknown): PaginationQuery =>
  paginationQuerySchema.parse(query);
