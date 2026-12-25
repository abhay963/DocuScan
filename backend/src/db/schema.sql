-- DocuScan — multi-tenant business intelligence schema
-- Safe to run repeatedly: uses IF NOT EXISTS everywhere.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

/* ------------------------------------------------------------------ */
/* Users (Clerk identity)                                              */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_id      TEXT UNIQUE,          -- legacy Clerk identity (nullable after migration)
  email         TEXT,
  password_hash TEXT,                 -- bcrypt hash for email/password auth
  name          TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Migrate pre-existing installs: allow password auth alongside legacy clerk_id.
ALTER TABLE documents ADD COLUMN IF NOT EXISTS processing_stage TEXT;

ALTER TABLE users ALTER COLUMN clerk_id DROP NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS name TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(lower(email)) WHERE email IS NOT NULL;

/* ------------------------------------------------------------------ */
/* Businesses — one per user (single-owner workspace)                  */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS businesses (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id  UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  business_code  TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL,
  business_type  TEXT,
  gstin          TEXT,
  address        JSONB NOT NULL DEFAULT '{}'::jsonb,
  contact        JSONB NOT NULL DEFAULT '{}'::jsonb,
  currency       TEXT NOT NULL DEFAULT 'INR',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_businesses_owner ON businesses(owner_user_id);

/* ------------------------------------------------------------------ */
/* Documents — uploaded files + processing metadata                    */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS documents (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id    UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  file_name      TEXT NOT NULL,
  mime_type      TEXT,
  file_size      BIGINT,
  file_hash      TEXT,
  file_data      BYTEA,
  doc_type       TEXT,
  status         TEXT NOT NULL DEFAULT 'uploaded'
                   CHECK (status IN ('uploaded','processing','extracted','needs_review','confirmed','failed')),
  page_count     INTEGER,
  extraction     JSONB NOT NULL DEFAULT '{}'::jsonb,
  error          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_documents_business ON documents(business_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(business_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_documents_dedup
  ON documents(business_id, file_hash) WHERE file_hash IS NOT NULL;

/* ------------------------------------------------------------------ */
/* Vendors                                                             */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS vendors (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  gstin       TEXT,
  contact     JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_vendors_name
  ON vendors(business_id, lower(name));

/* ------------------------------------------------------------------ */
/* Invoices                                                            */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS invoices (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id    UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  document_id    UUID REFERENCES documents(id) ON DELETE SET NULL,
  invoice_number TEXT,
  vendor_id      UUID REFERENCES vendors(id) ON DELETE SET NULL,
  vendor_name    TEXT,
  invoice_date   DATE,
  due_date       DATE,
  subtotal       NUMERIC(14,2),
  tax_amount     NUMERIC(14,2),
  total          NUMERIC(14,2),
  currency       TEXT NOT NULL DEFAULT 'INR',
  status         TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('draft','pending','paid','partial','overdue','cancelled')),
  source         TEXT NOT NULL DEFAULT 'manual',
  confidence     NUMERIC(4,3),
  validation     JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invoices_business ON invoices(business_id);
CREATE INDEX IF NOT EXISTS idx_invoices_vendor ON invoices(business_id, vendor_id);
CREATE INDEX IF NOT EXISTS idx_invoices_date ON invoices(business_id, invoice_date);

/* ------------------------------------------------------------------ */
/* Invoice items                                                       */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS invoice_items (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id  UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  invoice_id   UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description  TEXT,
  quantity     NUMERIC(14,3),
  unit         TEXT,
  unit_price   NUMERIC(14,2),
  amount       NUMERIC(14,2),
  product_id   UUID
);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id);

/* ------------------------------------------------------------------ */
/* Purchase orders                                                     */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS purchase_orders (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id    UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  document_id    UUID REFERENCES documents(id) ON DELETE SET NULL,
  po_number      TEXT,
  vendor_id      UUID REFERENCES vendors(id) ON DELETE SET NULL,
  vendor_name    TEXT,
  order_date     DATE,
  expected_date  DATE,
  status         TEXT NOT NULL DEFAULT 'open'
                   CHECK (status IN ('draft','open','partial','received','cancelled')),
  subtotal       NUMERIC(14,2),
  tax_amount     NUMERIC(14,2),
  total          NUMERIC(14,2),
  currency       TEXT NOT NULL DEFAULT 'INR',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pos_business ON purchase_orders(business_id);

/* ------------------------------------------------------------------ */
/* Goods receipts                                                      */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS goods_receipts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id   UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  document_id   UUID REFERENCES documents(id) ON DELETE SET NULL,
  po_id         UUID REFERENCES purchase_orders(id) ON DELETE SET NULL,
  gr_number     TEXT,
  receipt_date  DATE,
  status        TEXT NOT NULL DEFAULT 'received',
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS goods_receipt_items (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id       UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  goods_receipt_id  UUID NOT NULL REFERENCES goods_receipts(id) ON DELETE CASCADE,
  description       TEXT,
  quantity_received NUMERIC(14,3),
  unit              TEXT
);

CREATE INDEX IF NOT EXISTS idx_gr_business ON goods_receipts(business_id);

/* ------------------------------------------------------------------ */
/* Sales                                                               */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS sales (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id   UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  document_id   UUID REFERENCES documents(id) ON DELETE SET NULL,
  sale_number   TEXT,
  customer_name TEXT,
  sale_date     DATE,
  subtotal      NUMERIC(14,2),
  tax_amount    NUMERIC(14,2),
  total         NUMERIC(14,2),
  currency      TEXT NOT NULL DEFAULT 'INR',
  status        TEXT NOT NULL DEFAULT 'completed',
  source        TEXT NOT NULL DEFAULT 'manual',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sales_business ON sales(business_id);
CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(business_id, sale_date);

/* ------------------------------------------------------------------ */
/* Expenses                                                            */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS expenses (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id   UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  document_id   UUID REFERENCES documents(id) ON DELETE SET NULL,
  expense_date  DATE,
  category      TEXT,
  vendor_id     UUID REFERENCES vendors(id) ON DELETE SET NULL,
  vendor_name   TEXT,
  description   TEXT,
  amount        NUMERIC(14,2),
  tax_amount    NUMERIC(14,2),
  payment_method TEXT,
  source        TEXT NOT NULL DEFAULT 'manual',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_expenses_business ON expenses(business_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(business_id, expense_date);

/* ------------------------------------------------------------------ */
/* Products / inventory                                                */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS products (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id    UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  sku            TEXT,
  name           TEXT NOT NULL,
  category       TEXT,
  unit           TEXT,
  unit_price     NUMERIC(14,2),
  current_stock  NUMERIC(14,3) NOT NULL DEFAULT 0,
  reorder_level  NUMERIC(14,3) NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_products_sku
  ON products(business_id, lower(sku)) WHERE sku IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_business ON products(business_id);

/* ------------------------------------------------------------------ */
/* Payments                                                            */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS payments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id   UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  document_id   UUID REFERENCES documents(id) ON DELETE SET NULL,
  invoice_id    UUID REFERENCES invoices(id) ON DELETE SET NULL,
  vendor_id     UUID REFERENCES vendors(id) ON DELETE SET NULL,
  amount        NUMERIC(14,2) NOT NULL,
  payment_date  DATE,
  method        TEXT,
  reference     TEXT,
  status        TEXT NOT NULL DEFAULT 'completed'
                  CHECK (status IN ('pending','completed','failed','refunded')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_business ON payments(business_id);

/* ------------------------------------------------------------------ */
/* Reconciliation results                                              */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS reconciliation_results (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id  UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  document_id  UUID REFERENCES documents(id) ON DELETE SET NULL,
  check_type   TEXT NOT NULL,
  status       TEXT NOT NULL
                 CHECK (status IN ('PASSED','NEEDS_REVIEW','FAILED')),
  details      JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recon_business ON reconciliation_results(business_id);

/* ------------------------------------------------------------------ */
/* Audit events                                                        */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS audit_events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id   UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action        TEXT NOT NULL,
  entity_type   TEXT,
  entity_id     UUID,
  metadata      JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_business ON audit_events(business_id, created_at DESC);

/* ------------------------------------------------------------------ */
/* Copilot chat history                                                */
/* ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS chat_messages (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id  UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  role         TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content      TEXT NOT NULL,
  tool_calls   JSONB,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chat_business ON chat_messages(business_id, created_at);

/* ------------------------------------------------------------------ */
/* Row-Level Security                                                  */
/* Every business-scoped table is isolated by app.business_id, which   */
/* is set transaction-locally by the tenant middleware.                */
/* ------------------------------------------------------------------ */

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'documents','vendors','invoices','invoice_items','purchase_orders',
    'goods_receipts','goods_receipt_items','sales','expenses','products',
    'payments','reconciliation_results','audit_events','chat_messages'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', t);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I
         USING (business_id = nullif(current_setting(''app.business_id'', true), '''')::uuid)
         WITH CHECK (business_id = nullif(current_setting(''app.business_id'', true), '''')::uuid)',
      t
    );
  END LOOP;
END $$;
