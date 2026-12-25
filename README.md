# DocuScan — AI Business Intelligence & Finance Automation

Turn unstructured business data — PDFs, scanned documents, images, Excel,
CSV, JSON — into structured, validated, searchable business intelligence.

## Architecture

```
backend/   Express 5 API (Node.js ESM)
  src/
    server.js               App entry, route mounting, error handling
    config/db.js            Neon PostgreSQL pool (pg)
    db/schema.sql           Multi-tenant schema + RLS policies
    db/migrate.js           Safe migration runner (npm run migrate)
    middleware/auth.js      JWT verification (httpOnly cookie), tenant resolution, withTenant()
    routes/
      business.routes.js    Workspace profile + onboarding
      documents.routes.js   Upload, list, review, confirm→records, download
      modules.js            CRUD factory → invoices/vendors/expenses/sales/
                            products/payments/purchase-orders/goods-receipts
      reconciliation.routes.js  Three-way match, duplicates, payments, tax
      analytics.routes.js   Dashboard KPIs, monthly series, CSV exports
      copilot.routes.js     AI chat with safe tool-calling
      crud.js               Generic tenant-scoped CRUD factory
    services/
      ingestion/index.js    Per-format parsers (pdf/image/xlsx/csv/json/txt)
      pipeline.js           Classify → extract → normalize → validate
      document.service.js   Legacy entity extraction (pdf-parse + Tesseract + Groq)
      jobs.js               Async document processing queue
      copilot.service.js    Tool-calling analytics copilot (no arbitrary SQL)
frontend/  React 19 + Vite + Tailwind 4 + Recharts + Framer Motion
  src/pages/   Landing, Onboarding, Dashboard, Documents, DocumentReview,
               Reconciliation, Analytics, Copilot, Settings, module CRUD pages
```

## Multi-tenancy & security

- Clerk authentication (`@clerk/backend` `verifyToken`) → local `users` row.
- One user → one `businesses` workspace (`owner_user_id` UNIQUE).
- **Postgres Row-Level Security** on every business-scoped table, enforced by
  `SET LOCAL app.business_id` inside `withTenant()` transactions.
- `business_id` is never accepted from the client; ownership derives solely
  from the verified JWT identity.
- All queries are parameterized; CRUD fields are allowlisted.

## Processing pipeline

```
Upload → detect type → ingest (pdf-text | OCR | xlsx | csv | json | txt)
       → Groq structured extraction (doc_type + fields + items + records)
       → normalize (amounts, dates, GSTIN) → validate (totals, GST, line math)
       → status: extracted | needs_review | failed
       → user review → confirm → invoice/expense/sale/PO/GR + vendor upsert
```

## Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env   # fill in values
npm run migrate        # applies schema.sql to Neon (idempotent)
npm run dev
```

Required env vars (`backend/.env`):

| Var | Purpose |
|---|---|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `GROQ_API_KEY` | Groq API key for extraction + copilot |
| `JWT_SECRET` | Secret for signing session JWTs |
| `JWT_TTL` | Token lifetime (default 7d) |
| `PORT` | API port (default 5000) |
| `CORS_ORIGINS` | Comma-separated frontend origins |

### Frontend

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL
npm run dev
```

## API overview (all under `/api/v1`, Bearer token required)

- `GET/POST/PATCH /business`, `POST /business/onboarding`
- `POST/GET/DELETE /documents`, `GET /documents/:id`, `GET /documents/:id/file`,
  `POST /documents/:id/confirm`
- CRUD: `/invoices` `/vendors` `/expenses` `/sales` `/products` `/payments`
  `/purchase-orders` `/goods-receipts` (list supports `?page&limit&q&from&to&filters`)
- `POST /reconciliation/run`, `GET /reconciliation`
- `GET /analytics/dashboard`, `GET /analytics/report/:type.csv`
- `POST /copilot/chat`, `GET/DELETE /copilot/history`

## Testing

```bash
cd backend && npm test   # node:test unit tests (normalization, hashing, type detection)
cd frontend && npm run build
```

## Notes

- Original uploaded files are preserved in `documents.file_data` (BYTEA).
- Duplicate uploads are detected via SHA-256 file hash per business.
- Low-confidence or validation-flagged extractions go to `needs_review`
  and are never auto-posted to financial records.
- The copilot uses a fixed set of parameterized analytics tools — the LLM
  cannot execute arbitrary SQL or cross tenant boundaries.
- LangGraph agent services can be added later behind the same tool layer;
  the copilot service is already structured as explicit state + tool loop.
