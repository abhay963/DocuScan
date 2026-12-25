import XLSX from "xlsx";
import { parse } from "csv-parse/sync";
import Tesseract from "tesseract.js";

import {
  extractPDFText,
  extractTextUsingOCR,
  cleanText,
} from "../document.service.js";

export const MIN_TEXT_LENGTH = 50;

const IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/tiff",
  "image/bmp",
]);

const TEXT_MIMES = new Set(["text/plain", "text/csv"]);

export function detectKind(mimeType, fileName = "") {
  const mime = (mimeType || "").toLowerCase();
  const ext = fileName.toLowerCase().split(".").pop() || "";

  if (mime === "application/pdf" || ext === "pdf") return "pdf";
  if (
    mime === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    mime === "application/vnd.ms-excel" ||
    ext === "xlsx" || ext === "xls"
  )
    return "spreadsheet";
  if (mime === "text/csv" || ext === "csv") return "csv";
  if (mime === "application/json" || ext === "json") return "json";
  if (IMAGE_MIMES.has(mime) || ["png", "jpg", "jpeg", "webp", "tiff", "bmp"].includes(ext))
    return "image";
  if (TEXT_MIMES.has(mime) || ext === "txt") return "text";
  return "unknown";
}

/* ------------------------------------------------------------------ */
/* PDF                                                                 */
/* ------------------------------------------------------------------ */

async function ingestPdf(buffer) {
  let extracted = await extractPDFText(buffer);
  let source = "pdf-text";

  if ((extracted.text || "").trim().length < MIN_TEXT_LENGTH) {
    extracted = await extractTextUsingOCR(buffer);
    source = "ocr";
  }

  return {
    text: cleanText(extracted.text || ""),
    pageCount: extracted.pageCount || 0,
    source,
    rows: null,
  };
}

/* ------------------------------------------------------------------ */
/* Image (direct OCR)                                                  */
/* ------------------------------------------------------------------ */

async function ingestImage(buffer) {
  const result = await Tesseract.recognize(buffer, "eng", {
    logger: () => {},
  });
  return {
    text: cleanText(result.data?.text || ""),
    pageCount: 1,
    source: "image-ocr",
    rows: null,
  };
}

/* ------------------------------------------------------------------ */
/* CSV                                                                 */
/* ------------------------------------------------------------------ */

async function ingestCsv(buffer) {
  const text = buffer.toString("utf8");
  const records = parse(text, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });

  // Build a readable text rendering for the LLM as well.
  const headers = records.length ? Object.keys(records[0]) : [];
  const lines = records.slice(0, 200).map((r) =>
    headers.map((h) => `${h}: ${r[h] ?? ""}`).join(" | ")
  );

  return {
    text: cleanText([headers.join(" | "), ...lines].join("\n")),
    pageCount: 1,
    source: "csv",
    rows: records,
  };
}

/* ------------------------------------------------------------------ */
/* Excel                                                               */
/* ------------------------------------------------------------------ */

async function ingestSpreadsheet(buffer, fileName) {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const allRows = {};
  const textParts = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
    allRows[sheetName] = rows.slice(0, 500);

    if (rows.length) {
      const headers = Object.keys(rows[0]);
      textParts.push(
        `--- SHEET: ${sheetName} ---`,
        headers.join(" | "),
        ...rows
          .slice(0, 100)
          .map((r) => headers.map((h) => `${h}: ${r[h] ?? ""}`).join(" | "))
      );
    }
  }

  return {
    text: cleanText(textParts.join("\n")),
    pageCount: workbook.SheetNames.length,
    source: "spreadsheet",
    rows: allRows,
  };
}

/* ------------------------------------------------------------------ */
/* JSON                                                                */
/* ------------------------------------------------------------------ */

async function ingestJson(buffer) {
  const parsed = JSON.parse(buffer.toString("utf8"));

  // Tabular JSON: array of objects, or { rows: [...] }, or { sheets: {...} }
  let rows = null;
  let text = "";

  if (Array.isArray(parsed)) {
    rows = { Sheet1: parsed.slice(0, 500) };
  } else if (parsed && typeof parsed === "object") {
    if (Array.isArray(parsed.rows)) {
      rows = { Sheet1: parsed.rows.slice(0, 500) };
    } else if (parsed.sheets && typeof parsed.sheets === "object") {
      rows = {};
      for (const [name, sheetRows] of Object.entries(parsed.sheets)) {
        if (Array.isArray(sheetRows)) rows[name] = sheetRows.slice(0, 500);
      }
    }
  }

  if (rows) {
    const textParts = [];
    for (const [name, sheetRows] of Object.entries(rows)) {
      if (!sheetRows.length) continue;
      const headers = Object.keys(sheetRows[0]);
      textParts.push(
        `--- SHEET: ${name} ---`,
        headers.join(" | "),
        ...sheetRows
          .slice(0, 100)
          .map((r) => headers.map((h) => `${h}: ${r[h] ?? ""}`).join(" | "))
      );
    }
    text = textParts.join("\n");
  } else {
    text = JSON.stringify(parsed, null, 2).slice(0, 50000);
  }

  return {
    text: cleanText(text),
    pageCount: 1,
    source: "json",
    rows,
  };
}

/* ------------------------------------------------------------------ */
/* Plain text                                                          */
/* ------------------------------------------------------------------ */

async function ingestText(buffer) {
  return {
    text: cleanText(buffer.toString("utf8")),
    pageCount: 1,
    source: "text",
    rows: null,
  };
}

/* ------------------------------------------------------------------ */
/* Main entry                                                          */
/* ------------------------------------------------------------------ */

export async function ingest(buffer, mimeType, fileName) {
  const kind = detectKind(mimeType, fileName);

  switch (kind) {
    case "pdf":
      return ingestPdf(buffer);
    case "image":
      return ingestImage(buffer);
    case "csv":
      return ingestCsv(buffer);
    case "spreadsheet":
      return ingestSpreadsheet(buffer, fileName);
    case "json":
      return ingestJson(buffer);
    case "text":
      return ingestText(buffer);
    default:
      throw new Error(
        `Unsupported file type: ${mimeType || fileName}. ` +
          "Supported: PDF, images, Excel, CSV, JSON, TXT."
      );
  }
}
