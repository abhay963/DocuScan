import Groq from "groq-sdk";

import { withTenant } from "../middleware/auth.js";

/* ------------------------------------------------------------------ */
/* Safe analytics tools — fixed parameterized queries only.            */
/* The LLM can choose a tool and supply validated arguments; it can    */
/* never execute arbitrary SQL or touch another tenant's data.         */
/* ------------------------------------------------------------------ */

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

function periodRange(period) {
  const now = new Date();
  if (!period || period === "all") return {};
  if (period === "this_month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: start.toISOString().slice(0, 10), to: now.toISOString().slice(0, 10) };
  }
  if (period === "last_month") {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
  }
  const m = String(period).match(/^(\d{4})-(\d{2})$/);
  if (m) {
    const start = new Date(Number(m[1]), Number(m[2]) - 1, 1);
    const end = new Date(Number(m[1]), Number(m[2]), 0);
    return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
  }
  return {};
}

function dateClause(args, column) {
  const { from, to } = periodRange(args?.period);
  const parts = [];
  const vals = [];
  if (from) {
    vals.push(from);
    parts.push(`${column} >= $${vals.length + 1}`);
  }
  if (to) {
    vals.push(to);
    parts.push(`${column} <= $${vals.length + 1}`);
  }
  return { sql: parts.length ? ` AND ${parts.join(" AND ")}` : "", vals };
}

const TOOLS = {
  async get_kpis(client, businessId, args = {}) {
    const { rows } = await client.query(
      `SELECT
        (SELECT COALESCE(SUM(total),0) FROM sales WHERE business_id=$1) AS revenue,
        (SELECT COALESCE(SUM(amount),0) FROM expenses WHERE business_id=$1) AS expenses,
        (SELECT COUNT(*) FROM invoices WHERE business_id=$1) AS invoice_count,
        (SELECT COUNT(*) FROM vendors WHERE business_id=$1) AS vendor_count,
        (SELECT COUNT(*) FROM products WHERE business_id=$1) AS product_count`,
      [businessId]
    );
    return rows[0];
  },

  async monthly_trend(client, businessId, args = {}) {
    const months = Math.min(24, Math.max(1, Number(args.months) || 12));
    const start = new Date();
    start.setMonth(start.getMonth() - (months - 1), 1);
    const startStr = start.toISOString().slice(0, 10);
    const { rows } = await client.query(
      `SELECT to_char(m.d,'YYYY-MM') AS month, COALESCE(s.rev,0)::float AS revenue, COALESCE(e.exp,0)::float AS expenses
       FROM generate_series(date_trunc('month', $2::date), date_trunc('month', now()), '1 month') AS m(d)
       LEFT JOIN (
         SELECT date_trunc('month', sale_date) AS d, SUM(total) AS rev FROM sales
         WHERE business_id=$1 AND sale_date >= $2::date GROUP BY 1
       ) s ON s.d = m.d
       LEFT JOIN (
         SELECT date_trunc('month', expense_date) AS d, SUM(amount) AS exp FROM expenses
         WHERE business_id=$1 AND expense_date >= $2::date GROUP BY 1
       ) e ON e.d = m.d
       ORDER BY m.d`,
      [businessId, startStr]
    );
    return rows;
  },

  async total_expenses(client, businessId, args = {}) {
    const dc = dateClause(args, "expense_date");
    const vals = [businessId, ...dc.vals];
    const total = await client.query(
      `SELECT COALESCE(SUM(amount),0)::float AS total, COUNT(*)::int AS count
       FROM expenses WHERE business_id=$1${dc.sql}`,
      vals
    );
    const byCat = await client.query(
      `SELECT COALESCE(category,'Uncategorized') AS category, SUM(amount)::float AS total
       FROM expenses WHERE business_id=$1${dc.sql} GROUP BY 1 ORDER BY total DESC LIMIT 10`,
      vals
    );
    return { ...total.rows[0], by_category: byCat.rows };
  },

  async total_revenue(client, businessId, args = {}) {
    const dc = dateClause(args, "sale_date");
    const { rows } = await client.query(
      `SELECT COALESCE(SUM(total),0)::float AS total, COUNT(*)::int AS count
       FROM sales WHERE business_id=$1${dc.sql}`,
      [businessId, ...dc.vals]
    );
    return rows[0];
  },

  async top_vendors(client, businessId, args = {}) {
    const limit = Math.min(20, Math.max(1, Number(args.limit) || 5));
    const dc = dateClause(args, "e.expense_date");
    const { rows } = await client.query(
      `SELECT COALESCE(v.name, e.vendor_name, 'Unknown') AS vendor,
              SUM(e.amount)::float AS total, COUNT(*)::int AS bills
       FROM expenses e LEFT JOIN vendors v ON v.id = e.vendor_id
       WHERE e.business_id=$1${dc.sql}
       GROUP BY 1 ORDER BY total DESC LIMIT ${limit}`,
      [businessId, ...dc.vals]
    );
    return rows;
  },

  async top_expense_categories(client, businessId, args = {}) {
    const dc = dateClause(args, "expense_date");
    const { rows } = await client.query(
      `SELECT COALESCE(category,'Uncategorized') AS category,
              SUM(amount)::float AS total, COUNT(*)::int AS count
       FROM expenses WHERE business_id=$1${dc.sql}
       GROUP BY 1 ORDER BY total DESC LIMIT 10`,
      [businessId, ...dc.vals]
    );
    return rows;
  },

  async duplicate_invoices(client, businessId) {
    const { rows: byNumber } = await client.query(
      `SELECT invoice_number AS key, COUNT(*)::int AS count,
              array_agg(id) AS ids, array_agg(total::float) AS totals
       FROM invoices
       WHERE business_id=$1 AND invoice_number IS NOT NULL AND invoice_number <> ''
       GROUP BY invoice_number HAVING COUNT(*) > 1`,
      [businessId]
    );
    const { rows: byAmount } = await client.query(
      `SELECT 'vendor+date+amount: ' || vendor_id || ' @ ' || invoice_date || ' = ' || total AS key,
              COUNT(*)::int AS count, array_agg(id) AS ids, array_agg(total::float) AS totals
       FROM invoices
       WHERE business_id=$1 AND vendor_id IS NOT NULL AND invoice_date IS NOT NULL
       GROUP BY vendor_id, invoice_date, total HAVING COUNT(*) > 1`,
      [businessId]
    );
    return [...byNumber, ...byAmount];
  },

  async low_stock(client, businessId) {
    const { rows } = await client.query(
      `SELECT name, sku, current_stock::float AS stock, reorder_level::float AS reorder_level, unit
       FROM products WHERE business_id=$1 AND reorder_level > 0
         AND current_stock <= reorder_level
       ORDER BY current_stock ASC LIMIT 20`,
      [businessId]
    );
    return rows;
  },

  async outstanding_invoices(client, businessId) {
    const { rows } = await client.query(
      `SELECT invoice_number, vendor_name, invoice_date, due_date, total::float AS total, status
       FROM invoices WHERE business_id=$1 AND status IN ('pending','partial','overdue')
       ORDER BY due_date ASC NULLS LAST LIMIT 50`,
      [businessId]
    );
    return rows;
  },

  async invoice_status_summary(client, businessId) {
    const { rows } = await client.query(
      `SELECT status, COUNT(*)::int AS count, COALESCE(SUM(total),0)::float AS total
       FROM invoices WHERE business_id=$1 GROUP BY status`,
      [businessId]
    );
    return rows;
  },

  async recent_documents(client, businessId, args = {}) {
    const limit = Math.min(20, Math.max(1, Number(args.limit) || 10));
    const { rows } = await client.query(
      `SELECT file_name, doc_type, status, created_at
       FROM documents WHERE business_id=$1 ORDER BY created_at DESC LIMIT ${limit}`,
      [businessId]
    );
    return rows;
  },

  async search_records(client, businessId, args = {}) {
    const entity = String(args.entity || "").toLowerCase();
    const q = `%${String(args.query || "").slice(0, 100)}%`;
    const allowed = {
      invoices: `SELECT id, invoice_number, vendor_name, invoice_date, total::float AS total, status FROM invoices WHERE business_id=$1 AND (invoice_number ILIKE $2 OR vendor_name ILIKE $2) LIMIT 20`,
      expenses: `SELECT id, expense_date, category, vendor_name, description, amount::float AS amount FROM expenses WHERE business_id=$1 AND (description ILIKE $2 OR vendor_name ILIKE $2 OR category ILIKE $2) LIMIT 20`,
      sales: `SELECT id, sale_number, customer_name, sale_date, total::float AS total FROM sales WHERE business_id=$1 AND (customer_name ILIKE $2 OR sale_number ILIKE $2) LIMIT 20`,
      vendors: `SELECT id, name, gstin FROM vendors WHERE business_id=$1 AND (name ILIKE $2 OR gstin ILIKE $2) LIMIT 20`,
      products: `SELECT id, sku, name, category, current_stock::float AS stock FROM products WHERE business_id=$1 AND (name ILIKE $2 OR sku ILIKE $2 OR category ILIKE $2) LIMIT 20`,
      payments: `SELECT id, payment_date, amount::float AS amount, method, reference, status FROM payments WHERE business_id=$1 AND (reference ILIKE $2 OR method ILIKE $2) LIMIT 20`,
    };
    const sql = allowed[entity];
    if (!sql) return { error: `Unknown entity '${entity}'. Allowed: ${Object.keys(allowed).join(", ")}` };
    const { rows } = await client.query(sql, [businessId, q]);
    return rows;
  },
};

const TOOL_SPECS = Object.keys(TOOLS).map((name) => ({ name }));

const SYSTEM_PROMPT = `You are DocuScan Finance Copilot, an AI assistant for a small business owner.
You answer questions using ONLY the provided business data tools. You never invent figures.

Available tools (call by returning JSON):
- get_kpis {} — headline revenue, expenses, counts
- monthly_trend {months} — revenue vs expenses per month
- total_expenses {period} — period: "this_month" | "last_month" | "YYYY-MM" | "all"
- total_revenue {period}
- top_vendors {period, limit} — biggest suppliers by spend
- top_expense_categories {period}
- duplicate_invoices {} — possible duplicate invoices
- low_stock {} — products at/below reorder level
- outstanding_invoices {} — unpaid/partial invoices
- invoice_status_summary {}
- recent_documents {limit}
- search_records {entity, query} — entity: invoices|expenses|sales|vendors|products|payments

RESPOND WITH EXACTLY ONE JSON OBJECT, no markdown:
- To use a tool: {"tool": "<name>", "arguments": {...}}
- To finish: {"answer": "<concise, evidence-based answer with figures and time ranges>", "chart": {"type": "bar|line|pie", "title": "...", "labels": [...], "values": [...]} or null}

Rules:
- Always include real numbers from tool results. Mention the period.
- If data is empty, say what the user should add/import.
- For comparisons, call monthly_trend or both period tools.
- "chart" is optional; include it when a visual would help (e.g. trends, breakdowns).`;

function extractJson(text) {
  if (!text) return null;
  let s = text.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    return JSON.parse(s);
  } catch {
    const a = s.indexOf("{");
    const b = s.lastIndexOf("}");
    if (a !== -1 && b > a) {
      try {
        return JSON.parse(s.slice(a, b + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function runCopilot(businessId, userMessage, history = []) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not configured");
  const groq = new Groq({ apiKey });

  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: userMessage },
  ];

  const toolCalls = [];

  for (let step = 0; step < 6; step++) {
    const response = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages,
      reasoning_effort: "low",
      include_reasoning: false,
      stream: false,
      max_completion_tokens: 2000,
      temperature: 0.2,
    });

    const content = response.choices?.[0]?.message?.content || "";
    const parsed = extractJson(content);

    if (!parsed) {
      return {
        answer:
          content.trim() ||
          "I couldn't produce a structured response. Try rephrasing your question.",
        toolCalls,
        chart: null,
      };
    }

    if (parsed.tool) {
      const fn = TOOLS[parsed.tool];
      if (!fn) {
        messages.push({ role: "assistant", content });
        messages.push({
          role: "user",
          content: `Unknown tool '${parsed.tool}'. Available: ${TOOL_SPECS.map((t) => t.name).join(", ")}. Respond with valid JSON.`,
        });
        continue;
      }

      const args = parsed.arguments && typeof parsed.arguments === "object" ? parsed.arguments : {};
      const result = await withTenant(businessId, (client) =>
        fn(client, businessId, args)
      );

      toolCalls.push({ tool: parsed.tool, arguments: args });
      messages.push({ role: "assistant", content });
      messages.push({
        role: "user",
        content: `Tool '${parsed.tool}' result:\n${JSON.stringify(result).slice(0, 12000)}\n\nNow respond with {"answer": ..., "chart": ...} or another tool call.`,
      });
      continue;
    }

    return {
      answer: parsed.answer || "Done.",
      toolCalls,
      chart: parsed.chart && typeof parsed.chart === "object" ? parsed.chart : null,
    };
  }

  return {
    answer: "I gathered the data but couldn't compose a final answer. Please try a simpler question.",
    toolCalls,
    chart: null,
  };
}
