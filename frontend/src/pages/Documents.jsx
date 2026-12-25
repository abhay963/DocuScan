import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud, FileText, FileSpreadsheet, FileJson,
  Image as ImageIcon, File, Trash2, Eye, Loader2, Download,
} from "lucide-react";
import { toast } from "react-toastify";

import { api, apiBlob } from "../lib/api";
import { useUploads } from "../lib/uploads";
import { Badge, Button, Card, EmptyState, PageHeader, TableSkeleton } from "../components/ui";
import { formatFileSize, formatDateTime, DOC_TYPE_LABELS } from "../lib/format";

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.tif,.tiff,.bmp,.xlsx,.xls,.csv,.json,.txt";
const MAX_SIZE = 15 * 1024 * 1024;

function kindIcon(mime, name) {
  const n = (name || "").toLowerCase();
  if (mime === "application/pdf" || n.endsWith(".pdf")) return FileText;
  if (n.endsWith(".csv") || n.endsWith(".xlsx") || n.endsWith(".xls")) return FileSpreadsheet;
  if (n.endsWith(".json")) return FileJson;
  if (mime?.startsWith("image/")) return ImageIcon;
  return File;
}

const ACTIVE_STATUSES = new Set(["uploaded", "processing"]);

function RowProcessing() {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400">
      <Loader2 size={12} className="animate-spin text-orange-500" />
      <motion.span animate={{ opacity: [1, 0.45, 1] }} transition={{ duration: 1.2, repeat: Infinity }}>
        Processing
      </motion.span>
    </span>
  );
}

export default function Documents() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const { upload: queueUpload } = useUploads();
  const [dragOver, setDragOver] = useState(false);
  const [statusFilter, setStatusFilter] = useState(
    () => new URLSearchParams(window.location.search).get("status") || ""
  );
  const inputRef = useRef(null);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await api("/documents", { params: { limit: 50, status: statusFilter || undefined } });
      setRows(res.data || []);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const hasActive = rows.some((r) => ACTIVE_STATUSES.has(r.status));
    if (!hasActive) return;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [rows, load]);

  function uploadFile(file) {
    if (!file) return;
    if (file.size > MAX_SIZE) {
      toast.error("File exceeds the 15 MB limit");
      return;
    }
    setUploading(true);
    queueUpload(file);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    setTimeout(load, 800);
  }

  async function downloadFile(doc) {
    try {
      const blob = await apiBlob(`/documents/${doc.id}/file`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.file_name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function remove(doc) {
    if (!window.confirm(`Delete "${doc.file_name}"?`)) return;
    try {
      await api(`/documents/${doc.id}`, { method: "DELETE" });
      toast.success("Deleted");
      load();
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <div>
      <PageHeader
        title="Documents"
        subtitle="Upload business files — AI extracts and structures the data automatically"
        actions={
          <Button onClick={() => inputRef.current?.click()} loading={uploading}>
            <UploadCloud size={15} /> Upload file
          </Button>
        }
      />

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => uploadFile(e.target.files?.[0])}
      />
      <input ref={fileRef} type="file" className="hidden" />

      {/* Dropzone */}
      <Card
        className={`mb-6 cursor-pointer border-2 border-dashed p-9 text-center transition-all ${
          dragOver
            ? "border-orange-500 bg-orange-50 dark:bg-orange-500/10"
            : "border-gray-300 bg-white hover:border-orange-400 hover:bg-orange-50/40 dark:border-white/15 dark:bg-[#120e0e] dark:hover:border-orange-500/45 dark:hover:bg-orange-500/[0.04]"
        }`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); uploadFile(e.dataTransfer.files?.[0]); }}
      >
        <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-orange-200 bg-orange-50 text-orange-600 dark:border-[#ff4500]/30 dark:bg-[#ff4500]/12 dark:text-orange-400">
          <UploadCloud size={22} />
        </div>
        <p className="text-[14.5px] font-semibold text-gray-900 dark:text-white">
          Drag &amp; drop a file here, or click to upload
        </p>
        <p className="mt-1.5 text-[12.5px] text-gray-500 dark:text-zinc-400">
          PDF · Images · Excel · CSV · JSON · TXT — up to 15 MB. Invoices, receipts, POs, statements and sheets are auto-detected.
        </p>
      </Card>

      {/* Status filter pills */}
      <div className="mb-4 flex flex-wrap gap-2">
        {["", "needs_review", "extracted", "confirmed", "failed"].map((s) => (
          <button
            type="button"
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-full border px-3.5 py-1.5 text-[12px] font-semibold capitalize transition-all ${
              statusFilter === s
                ? "border-orange-500 bg-orange-500 text-white shadow-sm"
                : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-gray-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white"
            }`}
          >
            {s ? s.replace(/_/g, " ") : "All"}
          </button>
        ))}
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><TableSkeleton /></div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No documents yet"
              description="Upload invoices, receipts, purchase orders, bank statements or inventory sheets. The AI pipeline classifies, extracts and validates the data."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13.5px]">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-left dark:border-white/10 dark:bg-white/[0.03]">
                  <th className="px-4 py-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-zinc-400">File</th>
                  <th className="px-4 py-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-zinc-400">Type</th>
                  <th className="px-4 py-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-zinc-400">Status</th>
                  <th className="px-4 py-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-zinc-400">Confidence</th>
                  <th className="px-4 py-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-zinc-400">Uploaded</th>
                  <th className="w-32 px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/[0.06]">
                <AnimatePresence>
                  {rows.map((doc) => {
                    const Icon = kindIcon(doc.mime_type, doc.file_name);
                    const conf = doc.confidence !== null && doc.confidence !== undefined
                      ? Math.round(Number(doc.confidence) * 100)
                      : null;
                    return (
                      <motion.tr
                        key={doc.id}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="obsidian-no-css-transition transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.03]"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-700 dark:bg-white/[0.06] dark:text-orange-400">
                              <Icon size={16} />
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[240px] truncate font-medium text-gray-900 dark:text-white">
                                {doc.file_name}
                              </p>
                              <p className="text-[11.5px] text-gray-500 dark:text-zinc-400">
                                {formatFileSize(doc.file_size)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-[12.5px] font-medium text-gray-700 dark:text-zinc-300">
                            {doc.doc_type ? DOC_TYPE_LABELS[doc.doc_type] || doc.doc_type : "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {ACTIVE_STATUSES.has(doc.status) ? (
                            <RowProcessing />
                          ) : (
                            <Badge status={doc.status} />
                          )}
                          {doc.status === "failed" && doc.error && (
                            <p className="mt-1 max-w-[200px] truncate text-[11px] text-rose-600 dark:text-rose-400" title={doc.error}>
                              {doc.error}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {conf !== null ? (
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-gray-200 dark:bg-white/[0.08]">
                                <div
                                  className={`h-full rounded-full ${
                                    conf >= 70 ? "bg-emerald-500" : conf >= 50 ? "bg-amber-500" : "bg-rose-500"
                                  }`}
                                  style={{ width: `${conf}%` }}
                                />
                              </div>
                              <span className="text-xs font-semibold text-gray-700 dark:text-zinc-200 tabular-nums">
                                {conf}%
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400 dark:text-zinc-500">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[12.5px] text-gray-500 dark:text-zinc-400">
                          {formatDateTime(doc.created_at)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              to={`/app/documents/${doc.id}`}
                              className="rounded-lg p-1.5 text-gray-400 hover:bg-orange-50 hover:text-orange-600 dark:text-zinc-400 dark:hover:bg-orange-500/12 dark:hover:text-orange-400"
                              title="Review"
                            >
                              <Eye size={15} />
                            </Link>
                            <button
                              type="button"
                              onClick={() => downloadFile(doc)}
                              className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
                              title="Download"
                            >
                              <Download size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => remove(doc)}
                              className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-500/12 dark:hover:text-rose-300"
                              title="Delete"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
