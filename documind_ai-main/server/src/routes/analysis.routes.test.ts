import request from "supertest";
import { describe, expect, it, vi } from "vitest";

vi.mock("../middleware/authentication.js", () => ({
  requireAuth: (_req: unknown, _res: unknown, next: () => void) => next(),
  getAuthenticatedUser: () => ({
    userId: "00000000-0000-4000-8000-000000000010",
    sessionId: "00000000-0000-4000-8000-000000000011",
    name: "Test User",
    email: "test@example.com",
  }),
}));

import { app } from "../app.js";

describe("POST /api/analysis", () => {
  it("rejects invalid analysis requests before accessing the database", async () => {
    const response = await request(app).post("/api/analysis").send({
      documentIds: ["not-a-uuid"],
      instruction: "",
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      error: { message: "Request validation failed" },
    });
  });

  describe("analysis retrieval routes", () => {
    it("rejects invalid pagination and route IDs", async () => {
      const historyResponse = await request(app).get("/api/analysis?page=0&limit=101");
      const analysisResponse = await request(app).get("/api/analysis/not-a-uuid");
      const documentResponse = await request(app).get("/api/documents/not-a-uuid");

      expect(historyResponse.status).toBe(400);
      expect(analysisResponse.status).toBe(400);
      expect(documentResponse.status).toBe(400);
    });
  });
});
