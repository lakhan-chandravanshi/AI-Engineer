# Multi-Document Intelligence Workbench

A responsive React + TypeScript multi-document intelligence workbench with separate Dashboard, New Analysis, and Analysis History pages. It uses Vite, React Router, Tailwind CSS, Axios, and Lucide React.

Login and registration use the backend API. New accounts require a name, valid email, and password between 8 and 128 characters. The API issues a bearer token held in browser session storage; logging out revokes the active server session.

The New Analysis page provides reusable prompt suggestions, instruction validation, a character count, multiple document upload, and API-backed analysis submission and results.

The reusable document uploader supports PDF, TXT, CSV, PNG, JPG, and JPEG files (up to 10 files and 25 MB per file by default). Files are staged locally and uploaded only after the user clicks **Upload Documents**; upload progress is reported by the Axios request. Analysis can only include documents whose backend text extraction completed successfully.

The reusable analysis results view consumes typed API data and renders only the findings and source names supplied by the backend.

## Getting started

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

The copied `.env` sets `VITE_API_BASE_URL` to `http://localhost:3000/api`. Keep the `/api` suffix when pointing it at the local backend. If the variable is unset, the client uses the same-origin `/api` path, which requires a reverse proxy in front of the backend. Vite exposes `VITE_*` variables to browser code, so do not put secrets in them.

## Available scripts

- `npm run dev` — start the Vite development server
- `npm run build` — type-check and create a production build
- `npm run preview` — preview the production build
- `npm run lint` — run ESLint

## Project structure

```text
src/
  components/
    layout/       # Shared application shell and navigation
    dashboard/    # Analysis table and status components
    documents/    # Reusable multi-file upload
    analysis/     # Instruction editor and structured results view
  features/
    auth/         # Login, auth context, and route protection
    workbench/    # Routed pages and shared uploaded-document context
  services/
    api/          # Central Axios client and endpoint services
  types/          # API and domain interfaces
```

## Backend API contract

The centralized Axios service calls these routes relative to `VITE_API_BASE_URL` (which includes `/api`):

- `POST /documents/upload` — multipart field `files`; maps backend document metadata and extraction status.
- `POST /auth/register` and `POST /auth/login` — create an account or start a session.
- `POST /auth/logout` — revoke the current bearer-token session.
- `GET /documents?page=1&limit=1` — reads pagination totals for the dashboard's document statistic.
- `GET /analysis/pending?page=1&limit=5` — returns the signed-in user's pending/in-progress count and latest pending analyses.
- `POST /analysis` — sends JSON `{ documentIds, instruction }`; maps the backend's flat structured analysis response.
- `GET /analysis/:id` — maps the detail response's `result` and associated documents.
- `GET /analysis` — maps the paginated history response, including backend statuses and document counts.

Successful responses follow `{ success: true, data }`; errors follow `{ success: false, error: { message, details? } }`. The Axios client reads nested backend error messages and the UI includes loading and error feedback. The backend also returns pagination metadata for history. Analysis results render the backend-provided summary, findings, source citations, missing-information items, and key information without generating client-side findings or source documents.

To run the integrated application, configure and start the backend first (see `server/README.md` for PostgreSQL, migrations, and authentication setup), then start Vite with the `.env` above. The backend's default analysis implementation is deterministic mock analysis, not a general-purpose LLM.
