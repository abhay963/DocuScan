import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, AlertTriangle, Download } from "lucide-react";
import { toast } from "react-toastify";

import { api, apiBlob } from "../lib/api";
import { Badge, Button, Card, Input, PageHeader, Select, Spinner } from "../components/ui";
import { formatCurrency, formatFileSize, formatDateTime, DOC_TYPE_LABELS } from "../lib/format";

const ACTIONS = {
  invoice: [{ value: "auto", label: "Create Invoice (auto)" }, { value: "create_expense", label: "Record as Expense" }, { value: "create_sale", label: "Record as Sale" }],
  sales_invoice: [{ value: "auto", label: "Create Invoice (auto)" }, { value: "create_sale", label: "Record as Sale" }],
  expense_receipt: [{ value: "auto", label: "Record Expense (auto)" }, { value: "create_invoice", label: "Create Invoice" }],
  purchase_order: [{ value: "auto", label: "Create Purchase Order (auto)" }],
  goods_receipt: [{ value: "auto", label: "Create Goods Receipt (auto)" }],
  unknown: [
    { value: "create_invoice", label: "Create Invoice" },
    { value: "create_expense", label: "Record Expense" },
    { value: "create_sale", label: "Record Sale" },
    { value: "create_po", label: "Create Purchase Order" },
    { value: "create_gr", label: "Create Goods Receipt" },
  ],
};

const FIELDS = [
  ["invoice_number", "Invoice / Doc number"],
  ["vendor_name", "Vendor / Supplier"],
  ["customer_name", "Customer"],
  ["gstin", "GSTIN"],
  ["invoice_date", "Date"],
  ["due_date", "Due date"],
  ["subtotal", "Subtotal"],
  ["tax_amount", "Tax"],
  ["total", "Total"],
  ["currency", "Currency"],
  ["category", "Category"],
  ["description", "Description"],
  ["payment_method", "Payment method"],
  ["reference", "Reference"],
];

export default function DocumentReview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({});
  const [action, setAction] = useState("auto");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    api(`/documents/${id}`)
      .then((res) => {
        const d = res.data;
        setDoc(d);
        const ext = d.extraction || {};
        setForm({ ...(ext.document || {}) });
        const opts = ACTIONS[d.doc_type] || ACTIONS.unknown;
        setAction(opts[0].value);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function confirm() {
    setConfirming(true);
    try {
      const res = await api(`/documents/${id}/confirm`, {
        method: "POST",
        body: { action: action === "auto" ? undefined : action, overrides: form },
      });
      toast.success(`Record created (${res.data.record_type})`);
      navigate(
        `/app/${
          res.data.record_type === "invoices"
            ? "invoices"
            : res.data.record_type === "expenses"
              ? "expenses"
              : res.data.record_type === "sales"
                ? "sales"
                : res.data.record_type === "purchase_orders"
                  ? "purchases"
                  : res.data.record_type === "goods_receipts"
                    ? "purchases"
                    : "documents"
        }`
      );
    } catch (e) {
      toast.error(e.message);
    } finally {
      setConfirming(false);
    }
  }

  async function download() {
    try {
      const blob = await apiBlob(`/documents/${id}/file`);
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

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }
  if (!doc) {
    return (
      <p className="py-16 text-center text-sm text-gray-500 dark:text-zinc-400">
        Document not found.
      </p>
    );
  }

  const ext = doc.extraction || {};
  const issues = ext.issues || [];
  const items = ext.items || [];
  const canConfirm = ["extracted", "needs_review", "confirmed"].includes(doc.status) && doc.status !== "confirmed";
  const actionOptions = ACTIONS[doc.doc_type] || ACTIONS.unknown;

  return (
    <div>
      <Link
        to="/app/documents"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-gray-500 transition-colors hover:text-orange-600 dark:text-zinc-400 dark:hover:text-orange-400"
      >
        <ArrowLeft size={15} /> Back to documents
      </Link>

      <PageHeader
        title={doc.file_name}
        subtitle={`${formatFileSize(doc.file_size)} · uploaded ${formatDateTime(doc.created_at)}`}
        actions={
          <div className="flex items-center gap-2.5">
            <Badge status={doc.status} />
            <Button variant="secondary" size="sm" onClick={download}>
              <Download size={14} /> Original
            </Button>
          </div>
        }
      />

      {/* Meta strip */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-zinc-400">
            Detected type
          </p>
          <p className="mt-1.5 text-lg font-semibold tracking-[-0.02em] text-gray-900 dark:text-white">
            {DOC_TYPE_LABELS[doc.doc_type] || doc.doc_type || "Unknown"}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-zinc-400">
            Confidence
          </p>
          <p className="mt-1.5 text-lg font-semibold tracking-[-0.02em] text-emerald-600 dark:text-emerald-400 tabular-nums">
            {ext.confidence !== undefined && ext.confidence !== null ? `${Math.round(ext.confidence * 100)}%` : "—"}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-zinc-400">
            Extraction source
          </p>
          <p className="mt-1.5 text-lg font-semibold tracking-[-0.02em] text-gray-900 dark:text-white">
            {ext.ingested?.source || "—"}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-zinc-400">
            Pages / sheets
          </p>
          <p className="mt-1.5 text-lg font-semibold tracking-[-0.02em] text-gray-900 dark:text-white tabular-nums">
            {doc.page_count ?? "—"}
          </p>
        </Card>
      </div>

      {/* Issues */}
      {issues.length > 0 && (
        <Card className="mb-6 border-amber-200 bg-amber-50/80 p-5 dark:border-amber-500/30 dark:bg-amber-500/[0.06]">
          <div className="mb-2 flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400" />
            <h3 className="text-[13.5px] font-semibold text-amber-800 dark:text-amber-300">
              Validation issues — review before confirming
            </h3>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-[13.5px] text-amber-700 dark:text-amber-200/90">
            {issues.slice(0, 10).map((issue, i) => <li key={i}>{issue}</li>)}
          </ul>
        </Card>
      )}

      {/* Extracted fields */}
      <Card className="mb-6 p-6">
        <h3 className="mb-4 text-[16px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
          Extracted fields
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FIELDS.map(([key, label]) => (
            <Input
              key={key}
              label={label}
              type={["subtotal", "tax_amount", "total"].includes(key) ? "number" : key.includes("date") ? "date" : "text"}
              step="0.01"
              value={form[key] ?? ""}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              disabled={!canConfirm}
            />
          ))}
        </div>
      </Card>

      {/* Line items */}
      {items.length > 0 && (
        <Card className="mb-6 overflow-hidden">
          <div className="border-b border-gray-200 px-6 py-4 dark:border-white/10">
            <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
              Line items ({items.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13.5px]">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-left text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400">
                  <th className="px-6 py-2.5">Description</th>
                  <th className="px-4 py-2.5">Qty</th>
                  <th className="px-4 py-2.5">Unit</th>
                  <th className="px-4 py-2.5">Unit price</th>
                  <th className="px-4 py-2.5">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/[0.06]">
                {items.slice(0, 50).map((it, i) => (
                  <tr key={i} className="hover:bg-gray-50 dark:hover:bg-white/[0.025]">
                    <td className="px-6 py-2.5 text-gray-800 dark:text-zinc-200">{it.description || "—"}</td>
                    <td className="px-4 py-2.5 text-gray-600 dark:text-zinc-400 tabular-nums">{it.quantity ?? "—"}</td>
                    <td className="px-4 py-2.5 text-gray-600 dark:text-zinc-400">{it.unit || "—"}</td>
                    <td className="px-4 py-2.5 text-gray-600 dark:text-zinc-400 tabular-nums">
                      {it.unit_price != null ? formatCurrency(it.unit_price) : "—"}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-gray-900 dark:text-white tabular-nums">
                      {it.amount != null ? formatCurrency(it.amount) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Extracted text preview */}
      {ext.extracted_text && (
        <Card className="mb-6 p-6">
          <h3 className="mb-3 text-[16px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
            Extracted text preview
          </h3>
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl border border-gray-200 bg-gray-50 p-4 font-mono text-[12px] leading-relaxed text-gray-700 dark:border-white/10 dark:bg-[#090707] dark:text-zinc-300">
            {ext.extracted_text.slice(0, 6000)}
          </pre>
        </Card>
      )}

      {/* Sticky Confirm bar */}
      {canConfirm && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="obsidian-no-css-transition sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-300 bg-white/95 p-4 shadow-xl backdrop-blur-xl dark:border-[#ff4500]/35 dark:bg-[#120e0e]/95 dark:shadow-[0_24px_60px_-16px_rgba(0,0,0,0.92),0_0_36px_-18px_rgba(255,69,0,0.45)]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-orange-600 dark:border-[#ff4500]/30 dark:bg-[#ff4500]/12 dark:text-orange-400">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <p className="text-[13.5px] font-semibold text-gray-900 dark:text-white">
                Ready to confirm
              </p>
              <p className="text-[12px] text-gray-500 dark:text-zinc-400">
                Review fields above, then create the business record.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {actionOptions.length > 1 && (
              <Select value={action} onChange={(e) => setAction(e.target.value)} className="w-56">
                {actionOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            )}
            <Button onClick={confirm} loading={confirming}>
              <CheckCircle2 size={15} /> Confirm &amp; create record
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
