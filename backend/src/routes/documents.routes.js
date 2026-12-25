import express from "express";
import multer from "multer";
import crypto from "node:crypto";

import pool from "../config/db.js";
import { requireAuth, requireBusiness, withTenant, audit } from "../middleware/auth.js";
import { enqueueDocumentJob, fileHashFor } from "../services/jobs.js";
import { detectKind } from "../services/ingestion/index.js";

const router = express.Router();
router.use(requireAuth, requireBusiness);

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB

const ALLOWED_KINDS = new Set(["pdf", "image", "spreadsheet", "csv", "json", "text"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
});

/* ------------------------------------------------------------------ */
/* POST /api/v1/documents — upload                                     */
/* ------------------------------------------------------------------ */

router.post("/", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "File is required" });
    }

    const { originalname, mimetype, buffer } = req.file;
    const kind = detectKind(mimetype, originalname);

    if (!ALLOWED_KINDS.has(kind)) {
      return res.status(400).json({
        success: false,
        message: `Unsupported file type '${mimetype || originalname}'. Supported: PDF, images, Excel, CSV, JSON, TXT.`,
      });
    }

    const hash = fileHashFor(buffer);

    const doc = await withTenant(req.business.id, async (client) => {
      // Duplicate detection: same file hash already uploaded for this business.
      const dup = await client.query(
        `SELECT id, file_name, status, created_at FROM documents
         WHERE business_id = $1 AND file_hash = $2`,
        [req.business.id, hash]
      );
      if (dup.rows.length) {
        return { duplicate: true, existing: dup.rows[0] };
      }

      const { rows } = await client.query(
        `INSERT INTO documents
           (business_id, file_name, mime_type, file_size, file_hash, file_data, status)
         VALUES ($1,$2,$3,$4,$5,$6,'uploaded')
         RETURNING id, file_name, mime_type, file_size, status, created_at`,
        [req.business.id, originalname, mimetype, buffer.length, hash, buffer]
      );

      await audit(client, req.business.id, req.user.id, "document.upload", "document", rows[0].id, {
        fileName: originalname,
        size: buffer.length,
      });
      return { duplicate: false, document: rows[0] };
    });

    if (doc.duplicate) {
      return res.status(409).json({
        success: false,
        duplicate: true,
        message: "This file has already been uploaded",
        existing: doc.existing,
      });
    }

    // Async processing — respond immediately, frontend polls status.
    enqueueDocumentJob({
      documentId: doc.document.id,
      buffer,
      fileName: originalname,
      mimeType: mimetype,
    });

    res.status(202).json({ success: true, data: doc.document, processing: true });
  } catch (err) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        success: false,
        message: `File exceeds the ${MAX_FILE_SIZE / 1024 / 1024} MB limit`,
      });
    }
    next(err);
  }
});

/* ------------------------------------------------------------------ */
/* GET /api/v1/documents — list                                        */
/* ------------------------------------------------------------------ */

router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const status = req.query.status;

    const { rows, total } = await withTenant(req.business.id, async (client) => {
      const params = [];
      let where = "WHERE business_id = $1";
      params.push(req.business.id);
      if (status) {
        params.push(status);
        where += ` AND status = $${params.length}`;
      }
      const count = await client.query(`SELECT COUNT(*)::int AS c FROM documents ${where}`, params);
      params.push(limit, (page - 1) * limit);
      const data = await client.query(
        `SELECT id, file_name, mime_type, file_size, doc_type, status, page_count,
                extraction->>'confidence' AS confidence, error, created_at, updated_at
         FROM documents ${where}
         ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params
      );
      return { rows: data.rows, total: count.rows[0].c };
    });

    res.json({
      success: true,
      data: rows,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------------------------ */
/* GET /api/v1/documents/:id — detail                                  */
/* ------------------------------------------------------------------ */

router.get("/:id", async (req, res, next) => {
  try {
    const doc = await withTenant(req.business.id, async (client) => {
      const { rows } = await client.query(
        `SELECT id, file_name, mime_type, file_size, doc_type, status, page_count,
                extraction, error, created_at, updated_at
         FROM documents WHERE id = $1 AND business_id = $2`,
        [req.params.id, req.business.id]
      );
      return rows[0] || null;
    });
    if (!doc) return res.status(404).json({ success: false, message: "Document not found" });
    res.json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------------------------ */
/* GET /api/v1/documents/:id/file — download original                  */
/* ------------------------------------------------------------------ */

router.get("/:id/file", async (req, res, next) => {
  try {
    const doc = await withTenant(req.business.id, async (client) => {
      const { rows } = await client.query(
        `SELECT file_name, mime_type, file_data FROM documents WHERE id = $1 AND business_id = $2`,
        [req.params.id, req.business.id]
      );
      return rows[0] || null;
    });
    if (!doc || !doc.file_data) {
      return res.status(404).json({ success: false, message: "File not found" });
    }
    res.setHeader("Content-Type", doc.mime_type || "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${encodeURIComponent(doc.file_name)}"`
    );
    res.send(doc.file_data);
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------------------------ */
/* POST /api/v1/documents/:id/confirm — turn extraction into records   */
/* ------------------------------------------------------------------ */

async function upsertVendor(client, businessId, name, gstin) {
  if (!name) return null;
  const { rows } = await client.query(
    `INSERT INTO vendors (business_id, name, gstin)
     VALUES ($1, $2, $3)
     ON CONFLICT (business_id, lower(name))
     DO UPDATE SET gstin = COALESCE(EXCLUDED.gstin, vendors.gstin), updated_at = now()
     RETURNING id`,
    [businessId, String(name).trim(), gstin || null]
  );
  return rows[0]?.id || null;
}

router.post("/:id/confirm", async (req, res, next) => {
  try {
    const { action, overrides = {} } = req.body || {};

    const doc = await withTenant(req.business.id, async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM documents WHERE id = $1 AND business_id = $2`,
        [req.params.id, req.business.id]
      );
      return rows[0] || null;
    });

    if (!doc) return res.status(404).json({ success: false, message: "Document not found" });
    if (!["extracted", "needs_review", "confirmed"].includes(doc.status)) {
      return res.status(400).json({
        success: false,
        message: `Document is not ready (status: ${doc.status})`,
      });
    }

    const extraction = doc.extraction || {};
    const d = { ...(extraction.document || {}), ...overrides };
    const items = extraction.items || [];
    const businessId = req.business.id;

    const created = await withTenant(businessId, async (client) => {
      const out = { vendor_id: null };

      if (d.vendor_name) {
        out.vendor_id = await upsertVendor(client, businessId, d.vendor_name, d.gstin);
      }

      const invoiceLike = ["invoice", "sales_invoice"].includes(doc.doc_type) || action === "create_invoice";
      const isExpense = doc.doc_type === "expense_receipt" || action === "create_expense";
      const isPO = doc.doc_type === "purchase_order" || action === "create_po";
      const isGR = doc.doc_type === "goods_receipt" || action === "create_gr";
      const isSale = action === "create_sale";

      const money = (v) => (v === null || v === undefined ? null : Number(v));

      if (invoiceLike || isSale || isExpense) {
        const table = isExpense ? "expenses" : isSale ? "sales" : "invoices";
        const cols = isExpense
          ? `(business_id, document_id, expense_date, category, vendor_id, vendor_name, description, amount, tax_amount, payment_method, source)`
          : isSale
            ? `(business_id, document_id, sale_number, customer_name, sale_date, subtotal, tax_amount, total, currency, source)`
            : `(business_id, document_id, invoice_number, vendor_id, vendor_name, invoice_date, due_date, subtotal, tax_amount, total, currency, source, confidence)`;
        const vals = isExpense
          ? [businessId, doc.id, d.invoice_date || d.expense_date || null, d.category || null, out.vendor_id, d.vendor_name || null, d.description || null, money(d.total ?? d.amount), money(d.tax_amount), d.payment_method || null, "document"]
          : isSale
            ? [businessId, doc.id, d.invoice_number || d.sale_number || null, d.customer_name || null, d.invoice_date || d.sale_date || null, money(d.subtotal), money(d.tax_amount), money(d.total), d.currency || "INR", "document"]
            : [businessId, doc.id, d.invoice_number || null, out.vendor_id, d.vendor_name || null, d.invoice_date || null, d.due_date || null, money(d.subtotal), money(d.tax_amount), money(d.total), d.currency || "INR", "document", extraction.confidence ?? null];

        const placeholders = vals.map((_, idx) => `$${idx + 1}`).join(", ");
        const { rows } = await client.query(
          `INSERT INTO ${table} ${cols} VALUES (${placeholders}) RETURNING id`,
          vals
        );
        out.record_id = rows[0].id;
        out.record_type = table;

        if (!isExpense && !isSale && items.length) {
          for (const it of items) {
            await client.query(
              `INSERT INTO invoice_items (business_id, invoice_id, description, quantity, unit, unit_price, amount)
               VALUES ($1,$2,$3,$4,$5,$6,$7)`,
              [businessId, rows[0].id, it.description || null, money(it.quantity), it.unit || null, money(it.unit_price), money(it.amount)]
            );
          }
        }
      } else if (isPO) {
        const { rows } = await client.query(
          `INSERT INTO purchase_orders
             (business_id, document_id, po_number, vendor_id, vendor_name, order_date, expected_date, subtotal, tax_amount, total, currency)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
          [businessId, doc.id, d.po_number || null, out.vendor_id, d.vendor_name || null,
           d.order_date || d.invoice_date || null, d.due_date || null,
           money(d.subtotal), money(d.tax_amount), money(d.total), d.currency || "INR"]
        );
        out.record_id = rows[0].id;
        out.record_type = "purchase_orders";
      } else if (isGR) {
        const { rows } = await client.query(
          `INSERT INTO goods_receipts (business_id, document_id, gr_number, receipt_date, status)
           VALUES ($1,$2,$3,$4,'received') RETURNING id`,
          [businessId, doc.id, d.gr_number || null, d.invoice_date || null]
        );
        for (const it of items.length ? items : [{ description: d.description }]) {
          await client.query(
            `INSERT INTO goods_receipt_items (business_id, goods_receipt_id, description, quantity_received, unit)
             VALUES ($1,$2,$3,$4,$5)`,
            [businessId, rows[0].id, it.description || null, money(it.quantity), it.unit || null]
          );
        }
        out.record_id = rows[0].id;
        out.record_type = "goods_receipts";
      } else {
        return res.status(400).json({
          success: false,
          message: `No confirm action for doc_type '${doc.doc_type}'. Use explicit action parameter.`,
        });
      }

      await client.query(
        `UPDATE documents SET status = 'confirmed', updated_at = now() WHERE id = $1 AND business_id = $2`,
        [doc.id, businessId]
      );
      await audit(client, businessId, req.user.id, "document.confirm", "document", doc.id, {
        record_type: out.record_type,
        record_id: out.record_id,
      });
      return out;
    });

    res.json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------------------------ */
/* DELETE /api/v1/documents/:id                                        */
/* ------------------------------------------------------------------ */

router.delete("/:id", async (req, res, next) => {
  try {
    const ok = await withTenant(req.business.id, async (client) => {
      const { rowCount } = await client.query(
        `DELETE FROM documents WHERE id = $1 AND business_id = $2`,
        [req.params.id, req.business.id]
      );
      if (rowCount) {
        await audit(client, req.business.id, req.user.id, "document.delete", "document", req.params.id, {});
      }
      return rowCount > 0;
    });
    if (!ok) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, message: "Deleted" });
  } catch (err) {
    next(err);
  }
});

export default router;
