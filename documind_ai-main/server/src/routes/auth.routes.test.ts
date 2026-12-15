import { Prisma } from "@prisma/client";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  userCreate: vi.fn(),
  userFindUnique: vi.fn(),
  sessionCreate: vi.fn(),
  sessionFindUnique: vi.fn(),
  sessionUpdate: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("../config/database.js", () => ({
  prisma: {
    user: {
      create: mocks.userCreate,
      findUnique: mocks.userFindUnique,
    },
    authSession: {
      create: mocks.sessionCreate,
      findUnique: mocks.sessionFindUnique,
      update: mocks.sessionUpdate,
    },
    $transaction: mocks.transaction,
  },
}));

import { app } from "../app.js";
import { hashSessionToken } from "../services/auth/auth.service.js";
import { hashPassword } from "../services/auth/password.js";

const testUser = {
  id: "00000000-0000-4000-8000-000000000010",
  name: "Test User",
  email: "person@example.com",
};
let passwordHash: string;

beforeAll(async () => {
  passwordHash = await hashPassword("correct-horse-battery");
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.userCreate.mockResolvedValue(testUser);
  mocks.userFindUnique.mockResolvedValue({ ...testUser, passwordHash });
  mocks.sessionCreate.mockResolvedValue({});
  mocks.sessionFindUnique.mockResolvedValue({
    id: "00000000-0000-4000-8000-000000000011",
    userId: testUser.id,
    expiresAt: new Date(Date.now() + 60_000),
    revokedAt: null,
    user: { name: testUser.name, email: testUser.email },
  });
  mocks.sessionUpdate.mockResolvedValue({});
  mocks.transaction.mockImplementation(
    async (operation: (transaction: unknown) => Promise<unknown>) =>
      operation({
        user: { create: mocks.userCreate },
        authSession: { create: mocks.sessionCreate },
      }),
  );
});

describe("authentication routes", () => {
  it("registers an account and stores only a hash of the issued session token", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "Test User",
      email: " PERSON@example.com ",
      password: "correct-horse-battery",
    });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      user: testUser,
      accessToken: expect.any(String),
      expiresAt: expect.any(String),
    });
    expect(mocks.userCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ email: "person@example.com" }),
      }),
    );
    expect(mocks.sessionCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: testUser.id,
        tokenHash: hashSessionToken(response.body.data.accessToken),
      }),
    });
  });

  it("returns a conflict when the email is already registered", async () => {
    mocks.userCreate.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    const response = await request(app).post("/api/auth/register").send({
      name: "Test User",
      email: "person@example.com",
      password: "correct-horse-battery",
    });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/already exists/);
  });

  it("logs in with a valid password and rejects an invalid password", async () => {
    const validResponse = await request(app).post("/api/auth/login").send({
      email: "PERSON@example.com",
      password: "correct-horse-battery",
    });
    const invalidResponse = await request(app).post("/api/auth/login").send({
      email: "person@example.com",
      password: "incorrect-password",
    });

    expect(validResponse.status).toBe(200);
    expect(validResponse.body.data.user).toEqual(testUser);
    expect(invalidResponse.status).toBe(401);
    expect(invalidResponse.body.error.message).toBe("Invalid email or password");
  });

  it("revokes the active session on logout and protects private routes", async () => {
    const unauthorizedResponse = await request(app).get("/api/documents");
    const logoutResponse = await request(app)
      .post("/api/auth/logout")
      .set("Authorization", "Bearer valid-session-token");

    expect(unauthorizedResponse.status).toBe(401);
    expect(logoutResponse.status).toBe(200);
    expect(mocks.sessionUpdate).toHaveBeenCalledWith({
      where: { id: "00000000-0000-4000-8000-000000000011" },
      data: { revokedAt: expect.any(Date) },
    });
  });
});
