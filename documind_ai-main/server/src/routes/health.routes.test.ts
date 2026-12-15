import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.js";

describe("GET /api/health", () => {
  it("returns a healthy status and timestamp", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: { status: "ok" },
    });
    expect(Number.isNaN(Date.parse(response.body.data.timestamp))).toBe(false);
  });
});
