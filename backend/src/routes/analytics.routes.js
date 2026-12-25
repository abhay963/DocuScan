import express from "express";

import { requireAuth, requireBusiness, withTenant } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth, requireBusiness);

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/* GET /api/v1/analytics/dashboard — KPIs and chart series */
router.get("/dashboard", async (req, res, next) => {
  try {
    const businessId = req.business.id;

    const data = await withTenant(businessId, async (client) => {
      const q = (sql, params = []) => client.query(sql, params);

      const [
        revenue,
        expenses,
        invoices,
        vendors,
        products,
        outstanding,
        monthly,
        vendorSpend,
        categorySpend,
        invoiceStatus,
        recentActivity,
        lowStock,
        docCount,
      ] = await Promise.all([
        q(`SELECT COALESCE(SUM(total),0)::float AS v FROM sales WHERE business_id=$1`, [businessId]),
        q(`SELECT COALESCE(SUM(amount),0)::float AS v FROM expenses WHERE business_id=$1`, [businessId]),
        q(`SELECT COUNT(*)::int AS c, COALESCE(SUM(total),0)::float AS v FROM invoices WHERE business_id=$1`, [businessId]),
        q(`SELECT COUNT(*)::int AS c FROM vendors WHERE business_id=$1`, [businessId]),
        q(`SELECT COUNT(*)::int AS c FROM products WHERE business_id=$1`, [businessId]),
        q(
          `SELECT COALESCE(SUM(i.total),0)::float AS v FROM invoices i
           WHERE i.business_id=$1 AND i.status IN ('pending','partial','overdue')`,
          [businessId]
        ),
        q(
          `SELECT to_char(d, 'YYYY-MM') AS month,
                  COALESCE(SUM(rev),0)::float AS revenue,
                  COALESCE(SUM(exp),0)::float AS expenses
           FROM (
             SELECT date_trunc('month', sale_date)::date AS d, SUM(total) AS rev, 0 AS exp
             FROM sales WHERE business_id=$1 AND sale_date IS NOT NULL GROUP BY 1
             UNION ALL
             SELECT date_trunc('month', expense_date)::date, 0, SUM(amount)
             FROM expenses WHERE business_id=$1 AND expense_date IS NOT NULL GROUP BY 1
           ) t
           GROUP BY d ORDER BY d DESC LIMIT 12`,
          [businessId]
        ),
        q(
          `SELECT COALESCE(v.name, e.vendor_name, 'Unknown') AS vendor,
                  SUM(e.amount)::float AS total, COUNT(*)::int AS count
           FROM expenses e LEFT JOIN vendors v ON v.id = e.vendor_id
           WHERE e.business_id=$1 GROUP BY 1 ORDER BY total DESC LIMIT 8`,
          [businessId]
        ),
        q(
          `SELECT COALESCE(category,'Uncategorized') AS category,
                  SUM(amount)::float AS total, COUNT(*)::int AS count
           FROM expenses WHERE business_id=$1 GROUP BY 1 ORDER BY total DESC LIMIT 8`,
          [businessId]
        ),
        q(
          `SELECT status, COUNT(*)::int AS count, COALESCE(SUM(total),0)::float AS total
           FROM invoices WHERE business_id=$1 GROUP BY status`,
          [businessId]
        ),
        q(
          `SELECT action, entity_type, created_at, metadata
           FROM audit_events WHERE business_id=$1
           ORDER BY created_at DESC LIMIT 10`,
          [businessId]
        ),
        q(
          `SELECT id, name, sku, current_stock, reorder_level, unit
           FROM products WHERE business_id=$1 AND reorder_level > 0
             AND current_stock <= reorder_level
           ORDER BY current_stock ASC LIMIT 10`,
          [businessId]
        ),
        q(`SELECT COUNT(*)::int AS c FROM documents WHERE business_id=$1`, [businessId]),
      ]);

      return {
        kpis: {
          totalRevenue: num(revenue.rows[0]?.v),
          totalExpenses: num(expenses.rows[0]?.v),
          netPosition: num(revenue.rows[0]?.v) - num(expenses.rows[0]?.v),
          invoiceCount: invoices.rows[0]?.c || 0,
          invoiceValue: num(invoices.rows[0]?.v),
          outstandingReceivables: num(outstanding.rows[0]?.v),
          vendorCount: vendors.rows[0]?.c || 0,
          productCount: products.rows[0]?.c || 0,
          documentCount: docCount.rows[0]?.c || 0,
        },
        monthly: monthly.rows.reverse(),
        vendorSpend: vendorSpend.rows,
        categorySpend: categorySpend.rows,
        invoiceStatus: invoiceStatus.rows,
        recentActivity: recentActivity.rows,
        lowStock: lowStock.rows,
      };
    });

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

/* GET /api/v1/analytics/report/:type.csv — export */
const REPORTS = {
  invoices: {
    sql: `SELECT invoice_number, vendor_name, invoice_date, due_date, subtotal, tax_amount, total, currency, status, created_at
          FROM invoices WHERE business_id=$1 ORDER BY invoice_date DESC NULLS LAST`,
    headers: ["invoice_number","vendor_name","invoice_date","due_date","subtotal","tax_amount","total","currency","status","created_at"],
  },
  expenses: {
    sql: `SELECT expense_date, category, vendor_name, description, amount, tax_amount, payment_method, source, created_at
          FROM expenses WHERE business_id=$1 ORDER BY expense_date DESC NULLS LAST`,
    headers: ["expense_date","category","vendor_name","description","amount","tax_amount","payment_method","source","created_at"],
  },
  sales: {
    sql: `SELECT sale_number, customer_name, sale_date, subtotal, tax_amount, total, currency, status, created_at
          FROM sales WHERE business_id=$1 ORDER BY sale_date DESC NULLS LAST`,
    headers: ["sale_number","customer_name","sale_date","subtotal","tax_amount","total","currency","status","created_at"],
  },
  vendors: {
    sql: `SELECT name, gstin, contact, created_at FROM vendors WHERE business_id=$1 ORDER BY name`,
    headers: ["name","gstin","contact","created_at"],
  },
  products: {
    sql: `SELECT sku, name, category, unit, unit_price, current_stock, reorder_level, updated_at
          FROM products WHERE business_id=$1 ORDER BY name`,
    headers: ["sku","name","category","unit","unit_price","current_stock","reorder_level","updated_at"],
  },
  payments: {
    sql: `SELECT payment_date, amount, method, reference, status, created_at
          FROM payments WHERE business_id=$1 ORDER BY payment_date DESC NULLS LAST`,
    headers: ["payment_date","amount","method","reference","status","created_at"],
  },
};

router.get("/report/:type.csv", async (req, res, next) => {
  try {
    const report = REPORTS[req.params.type];
    if (!report) {
      return res.status(404).json({ success: false, message: "Unknown report type" });
    }

    const rows = await withTenant(req.business.id, async (client) => {
      const { rows } = await client.query(report.sql, [req.business.id]);
      return rows;
    });

    const esc = (v) => {
      if (v === null || v === undefined) return "";
      const s = typeof v === "object" ? JSON.stringify(v) : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const csv = [
      report.headers.join(","),
      ...rows.map((r) => report.headers.map((h) => esc(r[h])).join(",")),
    ].join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${req.params.type}-${Date.now()}.csv"`
    );
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

export default router;
