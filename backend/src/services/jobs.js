import pool from "../config/db.js";
import { processDocumentPipeline, fileHash } from "./pipeline.js";

/* ------------------------------------------------------------------ */
/* In-process async job runner                                         */
/* Documents are processed after the upload response returns; the      */
/* frontend polls GET /documents/:id for status.                       */
/* ------------------------------------------------------------------ */

const queue = [];
let running = false;

async function updateDoc(id, fields) {
  const sets = [];
  const vals = [];
  let i = 1;
  for (const [k, v] of Object.entries(fields)) {
    sets.push(`${k} = $${i++}`);
    vals.push(typeof v === "object" && v !== null ? JSON.stringify(v) : v);
  }
  vals.push(id);
  await pool.query(
    `UPDATE documents SET ${sets.join(", ")}, updated_at = now() WHERE id = $${i}`,
    vals
  );
}

async function runJob(job) {
  const { documentId, buffer, fileName, mimeType } = job;
  try {
    await updateDoc(documentId, { status: "processing", processing_stage: "queued" });

    const result = await processDocumentPipeline(buffer, fileName, mimeType, (stage) => {
      updateDoc(documentId, { processing_stage: stage }).catch(() => {});
    });

    // Remove bulky row data before persisting; keep extracted text capped.
    const { rows, extracted_text, ...extraction } = result;

    await updateDoc(documentId, {
      status: result.status,
      processing_stage: "done",
      doc_type: result.doc_type,
      page_count: result.ingested.pageCount,
      extraction: { ...extraction, extracted_text: extracted_text || null },
      error: null,
    });
  } catch (err) {
    console.error(`Document job ${documentId} failed:`, err);
    await updateDoc(documentId, {
      status: "failed",
      processing_stage: "failed",
      error: err.message || "Processing failed",
    });
  }
}

async function drain() {
  if (running) return;
  running = true;
  try {
    while (queue.length) {
      const job = queue.shift();
      await runJob(job);
    }
  } finally {
    running = false;
  }
}

export function enqueueDocumentJob(job) {
  queue.push(job);
  setImmediate(drain);
}

export function fileHashFor(buffer) {
  return fileHash(buffer);
}
