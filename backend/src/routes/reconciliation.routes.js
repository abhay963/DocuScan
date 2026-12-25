import express from "express";

import { requireAuth, requireBusiness, withTenant } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth, requireBusiness);

/* ------------------------------------------------------------------ */
/* Matching helpers                                                    */
/* ------------------------------------------------------------------ */

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function vendorKey(name) {
  return (name || "").toString().trim().toLowerCase().replace(/\s+/g, " ");
}

/* Three-way match: invoice ↔ PO ↔ goods receipt                    */
async function threeWayMatch(client, businessId) {
  const results = [];

  const { rows: invoices } = await client.query(
    `SELECT i.*, v.name AS vendor_name_norm FROM invoices i
     LEFT JOIN vendors v ON v.id = i.vendor_id
     WHERE i.business_id = $1 AND i.status NOT IN ('cancelled')`,
    [businessId]
  );

  const { rows: pos } = await client.query(
    `SELECT * FROM purchase_orders WHERE business_id = $1`,
    [businessId]
  );

  const { rows: grs } = await client.query(
    `SELECT g.*, p.po_number FROM goods_receipts g
     LEFT JOIN purchase_orders p ON p.id = g.po_id
     WHERE g.business_id = $1`,
    [businessId]
  );

  for (const inv of invoices) {
    const vKey = vendorKey(inv.vendor_name || inv.vendor_name_norm);
    const invTotal = num(inv.total);
    const invDate = inv.invoice_date;

    // Candidate POs: same vendor (if known) and similar total (±10%) or number ref
    const candidatePOs = pos.filter((po) => {
      const sameVendor =
        !vKey ||
        vendorKey(po.vendor_name) === vKey ||
        (inv.vendor_id && po.vendor_id === inv.vendor_id);
      const totalClose =
        !num(po.total) || Math.abs(num(po.total) - invTotal) <= Math.max(1, invTotal * 0.1);
      return sameVendor && totalClose;
    });

    const candidateGRs = grs.filter((gr) => {
      const linkedPO = candidatePOs.find((p) => p.id === gr.po_id);
      return linkedPO || (!vKey && !candidatePOs.length);
    });

    if (!candidatePOs.length && !candidateGRs.length) {
      results.push({
        check_type: "three_way_match",
        status: "NEEDS_REVIEW",
        entity: "invoice",
        entity_id: inv.id,
        details: {
          invoice_number: inv.invoice_number,
          vendor: inv.vendor_name || inv.vendor_name_norm,
          total: invTotal,
          reason: "No matching purchase order or goods receipt found",
        },
      });
      continue;
    }

    const issues = [];
    let status = "PASSED";

    for (const po of candidatePOs) {
      const diff = Math.abs(num(po.total) - invTotal);
      if (num(po.total) && diff > Math.max(1, invTotal * 0.02)) {
        issues.push({
          type: "price_mismatch",
          po_number: po.po_number,
          po_total: num(po.total),
          invoice_total: invTotal,
          difference: diff,
        });
        status = "FAILED";
      }
      if (po.order_date && invDate && po.order_date > invDate) {
        issues.push({
          type: "date_anomaly",
          reason: `Invoice date ${invDate} precedes PO order date ${po.order_date}`,
        });
        status = status === "FAILED" ? "FAILED" : "NEEDS_REVIEW";
      }
    }

    if (!candidateGRs.length) {
      issues.push({ type: "missing_goods_receipt", reason: "No goods receipt matched to this invoice/PO" });
      if (status === "PASSED") status = "NEEDS_REVIEW";
    }

    results.push({
      check_type: "three_way_match",
      status,
      entity: "invoice",
      entity_id: inv.id,
      details: {
        invoice_number: inv.invoice_number,
        vendor: inv.vendor_name || inv.vendor_name_norm,
        total: invTotal,
        matched_pos: candidatePOs.map((p) => p.po_number).filter(Boolean),
        matched_grs: candidateGRs.map((g) => g.gr_number).filter(Boolean),
        issues,
      },
    });
  }

  return results;
}

/* Duplicate invoice detection */
async function duplicateCheck(client, businessId) {
  const results = [];

  const { rows: dupNumbers } = await client.query(
    `SELECT invoice_number, COUNT(*) AS c, array_agg(id) AS ids, array_agg(total) AS totals
     FROM invoices
     WHERE business_id = $1 AND invoice_number IS NOT NULL AND invoice_number <> ''
     GROUP BY invoice_number HAVING COUNT(*) > 1`,
    [businessId]
  );

  for (const d of dupNumbers) {
    results.push({
      check_type: "duplicate_invoice",
      status: "FAILED",
      entity: "invoice_number",
      entity_id: null,
      details: {
        invoice_number: d.invoice_number,
        count: Number(d.c),
        invoice_ids: d.ids,
        totals: d.totals,
        reason: "Multiple invoices share the same invoice number",
      },
    });
  }

  // Same vendor + same total + same date
  const { rows: dupTotals } = await client.query(
    `SELECT vendor_id, invoice_date, total, COUNT(*) AS c, array_agg(id) AS ids
     FROM invoices
     WHERE business_id = $1 AND vendor_id IS NOT NULL AND invoice_date IS NOT NULL
     GROUP BY vendor_id, invoice_date, total HAVING COUNT(*) > 1`,
    [businessId]
  );

  for (const d of dupTotals) {
    results.push({
      check_type: "possible_duplicate",
      status: "NEEDS_REVIEW",
      entity: "invoice",
      entity_id: null,
      details: {
        vendor_id: d.vendor_id,
        date: d.invoice_date,
        total: num(d.total),
        count: Number(d.c),
        invoice_ids: d.ids,
        reason: "Same vendor, date and amount — possible duplicate",
      },
    });
  }

  return results;
}

/* Payment vs invoice reconciliation */
async function paymentCheck(client, businessId) {
  const results = [];

  const { rows: invoices } = await client.query(
    `SELECT * FROM invoices WHERE business_id = $1 AND status NOT IN ('cancelled')`,
    [businessId]
  );
  const { rows: payments } = await client.query(
    `SELECT * FROM payments WHERE business_id = $1 AND status = 'completed'`,
    [businessId]
  );

  const paidByInvoice = {};
  for (const p of payments) {
    if (p.invoice_id) {
      paidByInvoice[p.invoice_id] = (paidByInvoice[p.invoice_id] || 0) + num(p.amount);
    }
  }

  for (const inv of invoices) {
    const total = num(inv.total);
    if (!total) continue;
    const paid = paidByInvoice[inv.id] || 0;
    if (paid > total + 0.01) {
      results.push({
        check_type: "payment_mismatch",
        status: "FAILED",
        entity: "invoice",
        entity_id: inv.id,
        details: {
          invoice_number: inv.invoice_number,
          invoice_total: total,
          paid: paid,
          overpaid: paid - total,
          reason: "Payments exceed invoice total",
        },
      });
    } else if (paid > 0 && paid < total - 0.01) {
      results.push({
        check_type: "partial_payment",
        status: "NEEDS_REVIEW",
        entity: "invoice",
        entity_id: inv.id,
        details: {
          invoice_number: inv.invoice_number,
          invoice_total: total,
          paid,
          outstanding: total - paid,
          reason: "Invoice partially paid",
        },
      });
    }
  }

  // Payments with no invoice reference
  const orphanPayments = payments.filter((p) => !p.invoice_id);
  if (orphanPayments.length) {
    results.push({
      check_type: "unmatched_payment",
      status: "NEEDS_REVIEW",
      entity: "payment",
      entity_id: null,
      details: {
        count: orphanPayments.length,
        total: orphanPayments.reduce((s, p) => s + num(p.amount), 0),
        reason: "Payments not linked to any invoice",
      },
    });
  }

  return results;
}

/* Tax consistency: subtotal + tax ≈ total */
async function taxCheck(client, businessId) {
  const results = [];
  const { rows } = await client.query(
    `SELECT id, invoice_number, subtotal, tax_amount, total
     FROM invoices WHERE business_id = $1 AND subtotal IS NOT NULL AND total IS NOT NULL`,
    [businessId]
  );

  for (const inv of rows) {
    const expected = num(inv.subtotal) + num(inv.tax_amount || 0);
    const diff = Math.abs(expected - num(inv.total));
    if (diff > Math.max(1, num(inv.total) * 0.02)) {
      results.push({
        check_type: "tax_mismatch",
        status: "FAILED",
        entity: "invoice",
        entity_id: inv.id,
        details: {
          invoice_number: inv.invoice_number,
          subtotal: num(inv.subtotal),
          tax: num(inv.tax_amount),
          expected_total: expected,
          actual_total: num(inv.total),
          difference: diff,
          reason: "Subtotal + tax does not equal total",
        },
      });
    }
  }
  return results;
}

/* POST /api/v1/reconciliation/run — execute all checks */
router.post("/run", async (req, res, next) => {
  try {
    const businessId = req.business.id;
    const { from, to } = req.body || {};

    const results = await withTenant(businessId, async (client) => {
      const all = [
        ...(await threeWayMatch(client, businessId)),
        ...(await duplicateCheck(client, businessId)),
        ...(await paymentCheck(client, businessId)),
        ...(await taxCheck(client, businessId)),
      ];

      for (const r of all) {
        await client.query(
          `INSERT INTO reconciliation_results (business_id, check_type, status, details)
           VALUES ($1,$2,$3,$4)`,
          [businessId, r.check_type, r.status, JSON.stringify(r.details)]
        );
      }
      return all;
    });

    const summary = results.reduce(
      (acc, r) => {
        acc[r.status] = (acc[r.status] || 0) + 1;
        return acc;
      },
      { PASSED: 0, NEEDS_REVIEW: 0, FAILED: 0 }
    );

    res.json({ success: true, summary, results });
  } catch (err) {
    next(err);
  }
});

/* GET /api/v1/reconciliation — list stored results */
router.get("/", async (req, res, next) => {
  try {
    const { rows } = await withTenant(req.business.id, async (client) => {
      return client.query(
        `SELECT * FROM reconciliation_results
         ORDER BY created_at DESC LIMIT 200`
      );
    });
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});

export default router;
