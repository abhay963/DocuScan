import Groq from "groq-sdk";
import crypto from "node:crypto";

import { ingest } from "./ingestion/index.js";
import { extractJSON, splitTextIntoChunks } from "./document.service.js";

const CHUNK_SIZE = 6000;
const GROQ_DELAY_MS = 1200;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is missing in .env");
  return new Groq({ apiKey });
}

/* ------------------------------------------------------------------ */
/* Normalization helpers                                               */
/* ------------------------------------------------------------------ */

export function normalizeAmount(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;

  let s = String(value).trim();
  // Handle Indian numbering and currency symbols.
  s = s.replace(/[₹$€£,\s]/g, "");
  // Handle parentheses negatives and trailing minus.
  const neg = /^\(.*\)$/.test(s) || s.endsWith("-");
  s = s.replace(/[()]/g, "").replace(/-$/, "");

  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return neg ? -n : n;
}

export function normalizeDate(value) {
  if (!value) return null;
  const s = String(value).trim();

  // Already ISO
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);

  // dd/mm/yyyy or dd-mm-yyyy or dd.mm.yyyy
  let m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (m) {
    let [, d, mo, y] = m;
    if (y.length === 2) y = (Number(y) > 50 ? "19" : "20") + y;
    return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // Month name formats: "12 Jan 2024", "January 12, 2024"
  const months = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  };
  const toIso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  let mm = s.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (mm && months[mm[1].slice(0, 3).toLowerCase()] !== undefined) {
    return toIso(new Date(Number(mm[3]), months[mm[1].slice(0, 3).toLowerCase()], Number(mm[2])));
  }
  mm = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (mm && months[mm[2].slice(0, 3).toLowerCase()] !== undefined) {
    return toIso(new Date(Number(mm[3]), months[mm[2].slice(0, 3).toLowerCase()], Number(mm[1])));
  }

  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return toIso(parsed);
  }
  return null;
}

export function normalizeGstin(value) {
  if (!value) return null;
  const s = String(value).trim().toUpperCase();
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(s)
    ? s
    : s; // keep value, validation flags format issues separately
}

export function fileHash(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

/* ------------------------------------------------------------------ */
/* Structured extraction prompt                                        */
/* ------------------------------------------------------------------ */

const DOC_TYPES = [
  "invoice",
  "purchase_order",
  "goods_receipt",
  "expense_receipt",
  "sales_invoice",
  "sales_report",
  "bank_statement",
  "inventory_sheet",
  "unknown",
];

function buildPrompt(text) {
  return `You are a business document intelligence engine for an Indian SME finance platform.

Classify the document and extract structured business data. Rules:
1. Extract ONLY information explicitly present. Never invent or guess.
2. Field name synonyms are equivalent: Vendor/Supplier/Seller/Party Name/From = vendor_name; Bill To/Customer/Client = customer_name; Invoice No/Bill No/Doc No = invoice_number; PO No/Order No = po_number; Grand Total/Amount Payable/Net Amount = total.
3. Dates: convert to YYYY-MM-DD when possible, otherwise keep original.
4. Amounts: numbers only, no currency symbols or commas.
5. GSTIN must match Indian GSTIN format if present.
6. Line items: extract arrays of {description, quantity, unit, unit_price, amount}.
7. For tabular/spreadsheet data, map columns into the most appropriate record list (invoices, expenses, sales, products).
8. confidence: 0-1 overall extraction confidence.
9. issues: array of short strings describing ambiguities or validation concerns (empty array if none).
10. Return ONLY valid JSON, no markdown.

Return exactly this structure:
{
  "doc_type": "one of: ${DOC_TYPES.join(", ")}",
  "confidence": 0.0,
  "issues": [],
  "document": {
    "invoice_number": null, "po_number": null, "gr_number": null,
    "vendor_name": null, "customer_name": null, "gstin": null,
    "invoice_date": null, "due_date": null, "order_date": null,
    "subtotal": null, "tax_amount": null, "total": null,
    "currency": null, "payment_method": null, "category": null,
    "description": null, "reference": null
  },
  "items": [
    { "description": null, "quantity": null, "unit": null, "unit_price": null, "amount": null, "sku": null, "product_name": null, "category": null, "unit_cost": null, "stock": null }
  ],
  "records": []
}

"records" should contain normalized row objects when the source is tabular (sales, expenses, products, payments) — each object keeps original column names plus normalized fields where obvious.

DOCUMENT CONTENT:
${text}

END DOCUMENT. Return ONLY JSON.`;
}

/* ------------------------------------------------------------------ */
/* Groq structured extraction                                          */
/* ------------------------------------------------------------------ */

async function extractStructured(groq, text) {
  const chunks = splitTextIntoChunks(text);
  const merged = { items: [], records: [], issues: [] };
  let doc = null;
  let confidence = 0;
  let docType = "unknown";

  for (let i = 0; i < chunks.length; i++) {
    const chunkText = chunks[i].length > CHUNK_SIZE ? chunks[i].slice(0, CHUNK_SIZE) : chunks[i];
    const prompt =
      chunks.length > 1
        ? buildPrompt(chunkText) + `\n\n(This is part ${i + 1} of ${chunks.length} of a larger document.)`
        : buildPrompt(chunkText);

    const response = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: [{ role: "user", content: prompt }],
      reasoning_effort: "low",
      include_reasoning: false,
      stream: false,
      max_completion_tokens: 3000,
      temperature: 0,
    });

    const content = response.choices?.[0]?.message?.content;
    if (!content) continue;

    let parsed;
    try {
      parsed = extractJSON(content);
    } catch {
      continue;
    }

    if (i === 0 && parsed.doc_type) docType = parsed.doc_type;
    if (i === 0 && parsed.document) doc = parsed.document;
    if (parsed.items?.length) merged.items.push(...parsed.items);
    if (parsed.records?.length) merged.records.push(...parsed.records);
    if (parsed.issues?.length) merged.issues.push(...parsed.issues);
    confidence = Math.max(confidence, Number(parsed.confidence) || 0);

    if (i < chunks.length - 1) await sleep(GROQ_DELAY_MS);
  }

  return {
    doc_type: DOC_TYPES.includes(docType) ? docType : "unknown",
    confidence: Math.min(1, Math.max(0, confidence)),
    document: doc || {},
    items: merged.items,
    records: merged.records,
    issues: merged.issues,
  };
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

function validateExtraction(extracted) {
  const issues = [...(extracted.issues || [])];
  const doc = extracted.document || {};

  const subtotal = normalizeAmount(doc.subtotal);
  const tax = normalizeAmount(doc.tax_amount);
  const total = normalizeAmount(doc.total);

  if (total !== null && subtotal !== null && tax !== null) {
    const expected = subtotal + tax;
    if (Math.abs(expected - total) > Math.max(1, total * 0.02)) {
      issues.push(
        `Total mismatch: subtotal ${subtotal} + tax ${tax} = ${expected.toFixed(2)} but total is ${total}`
      );
    }
  }

  if (doc.gstin) {
    const gstin = String(doc.gstin).toUpperCase();
    const valid = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin);
    if (!valid) issues.push(`GSTIN '${doc.gstin}' does not match the Indian GSTIN format`);
  }

  if (extracted.items?.length) {
    for (const item of extracted.items) {
      const qty = normalizeAmount(item.quantity);
      const price = normalizeAmount(item.unit_price);
      const amt = normalizeAmount(item.amount);
      if (qty !== null && price !== null && amt !== null) {
        const expected = qty * price;
        if (Math.abs(expected - amt) > Math.max(0.5, amt * 0.05)) {
          issues.push(
            `Item '${item.description || "?"}': quantity × unit_price (${expected.toFixed(2)}) does not match amount ${amt}`
          );
        }
      }
    }
  }

  return issues;
}

/* ------------------------------------------------------------------ */
/* Main pipeline                                                       */
/* ------------------------------------------------------------------ */

export async function processDocumentPipeline(buffer, fileName, mimeType, onStage) {
  const stage = (s) => { try { onStage?.(s); } catch { /* noop */ } };

  // 1. Ingest → normalized text/rows
  stage("extracting");
  const ingested = await ingest(buffer, mimeType, fileName);

  if (!ingested.text || ingested.text.trim().length < 10) {
    throw new Error("Could not extract meaningful content from file");
  }

  // 2. Structured extraction via Groq
  stage("ai_understanding");
  const groq = getGroqClient();
  const extracted = await extractStructured(groq, ingested.text);

  // 3. Normalize document fields
  const d = extracted.document || {};
  const document = {
    invoice_number: d.invoice_number ?? d.bill_number ?? null,
    po_number: d.po_number ?? null,
    gr_number: d.gr_number ?? null,
    vendor_name: d.vendor_name ?? d.supplier ?? d.seller ?? d.party_name ?? null,
    customer_name: d.customer_name ?? d.bill_to ?? d.client ?? null,
    gstin: normalizeGstin(d.gstin),
    invoice_date: normalizeDate(d.invoice_date ?? d.date),
    due_date: normalizeDate(d.due_date),
    order_date: normalizeDate(d.order_date),
    subtotal: normalizeAmount(d.subtotal),
    tax_amount: normalizeAmount(d.tax_amount ?? d.tax ?? d.gst),
    total: normalizeAmount(d.total ?? d.grand_total ?? d.amount_payable ?? d.net_amount),
    currency: d.currency || "INR",
    payment_method: d.payment_method || null,
    category: d.category || null,
    description: d.description || null,
    reference: d.reference || null,
  };

  const items = (extracted.items || []).map((it) => ({
    description: it.description ?? it.product_name ?? null,
    quantity: normalizeAmount(it.quantity),
    unit: it.unit || null,
    unit_price: normalizeAmount(it.unit_price),
    amount: normalizeAmount(it.amount),
    sku: it.sku || null,
  }));

  // 4. Validate
  stage("validating");
  const normalized = { ...extracted, document, items };
  const issues = validateExtraction(normalized);

  const needsReview =
    extracted.confidence < 0.6 || issues.length > 0 || extracted.doc_type === "unknown";

  return {
    doc_type: extracted.doc_type,
    confidence: extracted.confidence,
    status: needsReview ? "needs_review" : "extracted",
    issues,
    document,
    items,
    records: extracted.records || [],
    ingested: {
      source: ingested.source,
      pageCount: ingested.pageCount,
      textLength: ingested.text.length,
      hasTabularRows: !!ingested.rows,
    },
    extracted_text: ingested.text.slice(0, 20000),
    rows: ingested.rows,
  };
}
