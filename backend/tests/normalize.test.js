import { test } from "node:test";
import assert from "node:assert/strict";

import {
  normalizeAmount,
  normalizeDate,
  normalizeGstin,
  fileHash,
} from "../src/services/pipeline.js";
import { detectKind } from "../src/services/ingestion/index.js";

test("normalizeAmount handles currency symbols and commas", () => {
  assert.equal(normalizeAmount("₹1,25,000.50"), 125000.5);
  assert.equal(normalizeAmount("$1,250"), 1250);
  assert.equal(normalizeAmount("(500)"), -500);
  assert.equal(normalizeAmount("1 000.25"), 1000.25);
  assert.equal(normalizeAmount("abc"), null);
  assert.equal(normalizeAmount(""), null);
  assert.equal(normalizeAmount(42), 42);
});

test("normalizeDate handles common formats", () => {
  assert.equal(normalizeDate("2024-01-15"), "2024-01-15");
  assert.equal(normalizeDate("15/01/2024"), "2024-01-15");
  assert.equal(normalizeDate("15-01-24"), "2024-01-15");
  assert.equal(normalizeDate("15.01.2024"), "2024-01-15");
  assert.equal(normalizeDate("Jan 15, 2024"), "2024-01-15");
  assert.equal(normalizeDate(""), null);
});

test("normalizeGstin uppercases", () => {
  assert.equal(normalizeGstin("22aaaaa0000a1z5"), "22AAAAA0000A1Z5");
  assert.equal(normalizeGstin(null), null);
});

test("fileHash is stable sha256", () => {
  const h = fileHash(Buffer.from("hello"));
  assert.equal(h.length, 64);
  assert.equal(fileHash(Buffer.from("hello")), h);
  assert.notEqual(fileHash(Buffer.from("world")), h);
});

test("detectKind classifies supported formats", () => {
  assert.equal(detectKind("application/pdf", "a.pdf"), "pdf");
  assert.equal(detectKind("image/png", "scan.png"), "image");
  assert.equal(detectKind("text/csv", "data.csv"), "csv");
  assert.equal(
    detectKind("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "book.xlsx"),
    "spreadsheet"
  );
  assert.equal(detectKind("application/json", "data.json"), "json");
  assert.equal(detectKind("application/zip", "archive.zip"), "unknown");
});
