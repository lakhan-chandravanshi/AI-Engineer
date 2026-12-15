# Multi-Document Intelligence Workbench — Backend

Express and TypeScript API for uploading documents, extracting text, comparing documents, and retrieving saved analyses.

## Architecture

The API is split into route, controller, service, and persistence layers:

- Routes connect endpoints to validation middleware and controllers.
- Controllers translate HTTP requests and service results into consistent JSON responses.
- Services handle uploads, extraction, analysis, and paginated retrieval.
- Document extractors implement a shared interface for PDF, text, CSV, and image input.
- Prisma provides PostgreSQL access and migrations.
- Zod validates environment variables, request bodies, route IDs, pagination, and AI-shaped results.
- Registration, login, and logout use PostgreSQL-backed users and revocable bearer-token sessions.
- Authenticated users can access only their own documents and analyses.

The analysis service calls an `AIService` interface once per document, then passes those separate results to a comparison call. The default implementation is `MockAIService`; it uses simple key/value and line-based heuristics. It is not a general-purpose language model.

## Technology stack

- Node.js, Express 5, TypeScript
- PostgreSQL and Prisma ORM
- Zod, Multer, dotenv, CORS, Helmet
- `pdf-parse`, `csv-parse`, and Tesseract.js
- Vitest and Supertest

## Folder structure

```text
server/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── config/        # Environment validation and Prisma client
│   ├── controllers/   # HTTP handlers
│   ├── errors/        # Typed application errors
│   ├── middleware/   # Upload, request validation, and error handling
│   ├── routes/        # Health, auth, document, and analysis routes
│   ├── services/
│   │   ├── ai/        # AI interface, schemas, and mock provider
│   │   └── extractors/# PDF, text, CSV, and OCR implementations
│   ├── types/         # API and domain types
│   ├── validation/    # Request schemas
│   ├── app.ts
│   └── server.ts
├── uploads/           # Runtime files; not served as static content
└── .env.example
```

## Database schema

- **Document** — UUID primary key, original and generated stored names, MIME type, size, extracted text, extraction status, and creation time.
- **Analysis** — UUID primary key, instruction, status, summary, JSONB structured result, and creation/update timestamps.
- **AnalysisDocument** — UUID join model with foreign keys to `Analysis` and `Document`; each analysis/document pair is unique.
- **User** and **AuthSession** — account credentials and hashed, expiring, revocable sessions. Documents and analyses belong to one user.

Deleting an analysis or document cascades to its join rows. Indexes support document extraction-status and analysis-status history queries; the join model is indexed by document ID.

## API

All responses use a JSON envelope with `success` and either `data` or `error`. List endpoints also return `pagination` (`page`, `limit`, `total`, `totalPages`). Pagination defaults to page 1 and 20 items, with a maximum of 100.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness response with status and timestamp. |
| `POST` | `/api/auth/register` | Register with `{ "name", "email", "password" }`; passwords must be 8–128 characters. |
| `POST` | `/api/auth/login` | Authenticate with `{ "email", "password" }`. |
| `POST` | `/api/auth/logout` | Revoke the current session; requires a bearer token. |
| `POST` | `/api/documents/upload` | Upload one or more files as multipart field `files`. Supports PDF, TXT, CSV, PNG, JPG, and JPEG; maximum 10 files and `MAX_UPLOAD_FILE_SIZE_BYTES` per file. |
| `GET` | `/api/documents` | Paginated document metadata. |
| `GET` | `/api/documents/:id` | Document metadata and extraction status. |
| `POST` | `/api/analysis` | Create an analysis from document IDs and an instruction. |
| `GET` | `/api/analysis` | Paginated analysis history with associated document names. |
| `GET` | `/api/analysis/pending` | Paginated pending and processing analyses; pagination total is the user's full pending count. |
| `GET` | `/api/analysis/:id` | Analysis details, structured result, and associated document references. |

All document and analysis endpoints require `Authorization: Bearer <accessToken>`. Successful registration and login return `{ success: true, data: { accessToken, expiresAt, user } }`. Sessions expire after seven days; logout revokes the active token. Passwords are hashed with Node.js `scrypt`, and only a SHA-256 hash of each random session token is stored. Data created before authentication was introduced is retained under a reserved, non-loginable legacy owner and is not visible to newly registered accounts.

Analysis request example:

```json
{
  "documentIds": ["00000000-0000-4000-8000-000000000001"],
  "instruction": "Summarize the supplied document."
}
```

`documentIds` must contain unique UUIDs. The instruction must contain 1–10,000 characters after trimming. Analysis requires every selected document to exist and have completed text extraction.

Analysis results distinguish interpretations from source facts using `provenance` fields. Finding sources include document IDs and names, extracted values, and source excerpts. The service validates these references and excerpts against the stored extracted text before saving the result.

## Installation and environment

From the `server` directory:

```powershell
npm install
Copy-Item .env.example .env
```

Edit `.env` and set `DATABASE_URL` to a PostgreSQL database you control. The example uses a clearly marked local password placeholder; it is not a credential. Do not commit `.env` or use real customer/banking data in seed or test fixtures.

| Variable | Purpose | Default |
| --- | --- | --- |
| `NODE_ENV` | Runtime environment (`development`, `test`, `production`) | `development` |
| `PORT` | HTTP port | `3000` |
| `DATABASE_URL` | PostgreSQL connection URL | Required |
| `MAX_UPLOAD_FILE_SIZE_BYTES` | Maximum size of each uploaded file | `26214400` (25 MiB) |
| `CORS_ORIGINS` | Comma-separated allowed HTTP(S) origins | `http://localhost:5173` |
| `AI_API_KEY` | Reserved for an external provider integration | Optional; setting it alone does not enable one |

## Database migrations and seed data

Generate the Prisma client and apply checked-in migrations:

```powershell
npm run prisma:generate
npx prisma migrate deploy
```

For local schema development, use `npx prisma migrate dev --name <migration-name>`. Seed the database with fictional sample documents and an example analysis:

```powershell
npm run db:seed
```

Check migration state with `npx prisma migrate status`. The migration files are checked in, but whether they have been applied depends on the configured database.

## Run the application

Development server with reload:

```powershell
npm run dev
```

Production-style build and start:

```powershell
npm run build
npm start
```

## Tests and verification

Run the backend test suite:

```powershell
npm test
```

Tests use synthetic documents, Supertest, mocked Prisma persistence, and a mocked AI service; they do not require a live database or LLM key. Automated extraction tests cover successful TXT/CSV extraction and corrupted PDF handling. OCR worker behavior is tested with a mock worker. The suite verifies the health, upload, document retrieval, analysis creation, provenance, and analysis retrieval flows, including invalid and oversized uploads.

Verification performed for this submission:

- `npm test`: **44 tests passed across 10 files**, including authentication, cross-user isolation, and pending-analysis retrieval.
- `npm run build`: **passed** (Prisma client generation and TypeScript compilation).
- Live PostgreSQL connectivity and applied migration state were not verified in this test run; migrations must be applied to the configured database before starting the API.

## AI implementation approach

`AIService` defines separate per-document analysis and cross-document comparison operations. `MockAIService` provides a deterministic, local fallback that extracts simple key/value facts and compares matching labels. Zod schemas validate each result, and source excerpts are checked against the matching document before the final structured JSON is persisted as JSONB.

No external LLM provider is currently implemented. `AI_API_KEY` is environment-only and reserved for a future provider adapter; supplying a key does not send documents to an external service.

## Security considerations

- Helmet is enabled; the Express identifying header is disabled.
- CORS origins are validated and restricted using `CORS_ORIGINS`.
- Upload count and file size are limited. File extension, declared MIME type, and practical signatures are checked.
- Stored filenames are server-generated UUIDs. Original filenames are sanitized, and uploaded files are stored outside public static serving.
- Uploads are never executed. Failed upload persistence removes temporary uploaded files.
- Request bodies, route IDs, pagination, and analysis instructions are validated with Zod.
- Passwords use `scrypt`; access tokens are random, expire after seven days, and are stored only as SHA-256 hashes. Logout revokes the current session.
- Registration does not return or log password hashes. Document and analysis reads and writes are scoped to the authenticated user.
- Unknown server errors return a generic response; stack traces and filesystem paths are not returned in API errors. Server errors are logged.
- Database credentials and any future provider keys belong in local/deployment environment configuration, not source control.

## Known limitations

- The default analysis is heuristic mock behavior, not an LLM; discrepancies outside simple matching key/value facts may be missed.
- There is no external AI provider adapter, job queue, rate limiting, or durable object storage.
- Files are stored on local disk. Extraction and analysis run in the request lifecycle.
- OCR currently uses Tesseract's English language model. Automated tests mock OCR and do not validate recognition accuracy on real-world images.
- Successful PDF extraction was smoke-checked but is not covered by an automated regression test.
- Automated tests isolate persistence with Prisma mocks; they do not test PostgreSQL connectivity or migration execution.
- Live database connectivity and migration application were not confirmed in the verification environment.

## Productionisation approach

Before production use, add request rate limits and resource/time limits, configure a real AI provider with strict data-handling controls, move uploads to private object storage, and process extraction/analysis through a durable queue. Add structured/redacted logging, monitoring, backups, retention/deletion policies, malware scanning, and deployment-specific CORS/TLS controls. Validate migrations and integration behavior against a managed PostgreSQL instance in CI and staging before release.
