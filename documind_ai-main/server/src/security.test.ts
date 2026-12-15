import express from "express";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { env } from "./config/env.js";
import { app } from "./app.js";
import { errorHandler } from "./middleware/error-handler.js";

describe("backend security defaults", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("allows configured browser origins and omits CORS headers for other origins", async () => {
    const allowedOrigin = env.CORS_ORIGINS[0];

    if (!allowedOrigin) {
      throw new Error("Test requires one configured CORS origin");
    }

    const allowedResponse = await request(app)
      .get("/api/health")
      .set("Origin", allowedOrigin);
    const rejectedResponse = await request(app)
      .get("/api/health")
      .set("Origin", "https://untrusted.invalid");

    expect(allowedResponse.headers["access-control-allow-origin"]).toBe(allowedOrigin);
    expect(rejectedResponse.headers["access-control-allow-origin"]).toBeUndefined();
    expect(allowedResponse.headers["x-powered-by"]).toBeUndefined();
  });

  it("returns generic server errors without stack traces or filesystem paths", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const testApp = express();

    testApp.get("/failure", () => {
      throw new Error("Failure at D:\\private\\server\\source.ts");
    });
    testApp.use(errorHandler);

    const response = await request(testApp).get("/failure");
    const responseText = JSON.stringify(response.body);

    expect(response.status).toBe(500);
    expect(response.body).toMatchObject({
      success: false,
      error: { message: "Internal server error" },
    });
    expect(responseText).not.toContain("D:\\private");
    expect(responseText).not.toContain("stack");
    expect(logError).toHaveBeenCalledOnce();
  });
});
