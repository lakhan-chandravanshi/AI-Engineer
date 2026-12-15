import { readdir } from "node:fs/promises";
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
import {
  sanitizeOriginalName,
  uploadDirectory,
} from "../middleware/document-upload.middleware.js";

const listUploadedFiles = async (): Promise<string[]> => {
  try {
    return (await readdir(uploadDirectory)).sort();
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return [];
    }

    throw error;
  }
};

describe("POST /api/documents/upload", () => {
  it("reduces path-like upload names to a safe basename", () => {
    expect(sanitizeOriginalName("../../reports/synthetic.txt")).toBe("synthetic.txt");
    expect(sanitizeOriginalName("C:\\fakepath\\synthetic.txt")).toBe("synthetic.txt");
  });

  it("rejects a MIME type that does not match the extension", async () => {
    const filesBeforeUpload = await listUploadedFiles();
    const response = await request(app)
      .post("/api/documents/upload")
      .attach("files", Buffer.from("synthetic text"), {
        filename: "sample.txt",
        contentType: "text/plain",
      })
      .attach("files", Buffer.from("not an image"), {
        filename: "document.pdf",
        contentType: "image/png",
      });
    const filesAfterUpload = await listUploadedFiles();

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      error: { message: "Unsupported file type or MIME type does not match extension" },
    });
    expect(filesAfterUpload).toEqual(filesBeforeUpload);
  });

  it("removes staged files when the file signature is invalid", async () => {
    const filesBeforeUpload = await listUploadedFiles();
    const response = await request(app)
      .post("/api/documents/upload")
      .attach("files", Buffer.from("not a PDF"), {
        filename: "../../unsafe.pdf",
        contentType: "application/pdf",
      });
    const filesAfterUpload = await listUploadedFiles();

    expect(response.status).toBe(400);
    expect(filesAfterUpload).toEqual(filesBeforeUpload);
  });

  it("rejects more than ten files and removes staged files", async () => {
    const filesBeforeUpload = await listUploadedFiles();
    let uploadRequest = request(app).post("/api/documents/upload");

    for (let index = 0; index < 11; index += 1) {
      uploadRequest = uploadRequest.attach("files", Buffer.from("synthetic text"), {
        filename: `sample-${index}.txt`,
        contentType: "text/plain",
      });
    }

    const response = await uploadRequest;
    const filesAfterUpload = await listUploadedFiles();

    expect(response.status).toBe(400);
    expect(filesAfterUpload).toEqual(filesBeforeUpload);
  });
});
