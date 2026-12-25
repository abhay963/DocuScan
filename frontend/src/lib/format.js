export function formatCurrency(value, currency = "INR") {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  }
}

export function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en-IN");
}

export function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

export function formatFileSize(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

const STATUS_STYLES = {
  // invoice/payment statuses — crisp in both Light & Obsidian Dark
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/12 dark:text-emerald-300 dark:ring-emerald-500/30",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/12 dark:text-emerald-300 dark:ring-emerald-500/30",
  partial: "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/12 dark:text-amber-300 dark:ring-amber-500/30",
  pending: "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/12 dark:text-sky-300 dark:ring-sky-500/30",
  open: "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/12 dark:text-sky-300 dark:ring-sky-500/30",
  overdue: "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/12 dark:text-rose-300 dark:ring-rose-500/30",
  failed: "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/12 dark:text-rose-300 dark:ring-rose-500/30",
  cancelled: "bg-gray-100 text-gray-700 ring-gray-500/20 dark:bg-white/[0.06] dark:text-zinc-300 dark:ring-white/[0.12]",
  draft: "bg-gray-100 text-gray-700 ring-gray-500/20 dark:bg-white/[0.06] dark:text-zinc-300 dark:ring-white/[0.12]",
  received: "bg-orange-50 text-orange-700 ring-orange-500/25 dark:bg-[#ff4500]/14 dark:text-[#ff9366] dark:ring-[#ff4500]/35",
  refunded: "bg-gray-100 text-gray-700 ring-gray-500/20 dark:bg-white/[0.06] dark:text-zinc-300 dark:ring-white/[0.12]",
  // document statuses
  uploaded: "bg-gray-100 text-gray-700 ring-gray-500/20 dark:bg-white/[0.06] dark:text-zinc-300 dark:ring-white/[0.12]",
  processing: "bg-orange-50 text-orange-700 ring-orange-500/25 dark:bg-[#ff4500]/14 dark:text-[#ff9366] dark:ring-[#ff4500]/35",
  extracted: "bg-teal-50 text-teal-700 ring-teal-600/20 dark:bg-teal-500/12 dark:text-teal-300 dark:ring-teal-500/30",
  needs_review: "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/12 dark:text-amber-300 dark:ring-amber-500/30",
  confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/12 dark:text-emerald-300 dark:ring-emerald-500/30",
  // reconciliation
  PASSED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/12 dark:text-emerald-300 dark:ring-emerald-500/30",
  NEEDS_REVIEW: "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/12 dark:text-amber-300 dark:ring-amber-500/30",
  FAILED: "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/12 dark:text-rose-300 dark:ring-rose-500/30",
};

export function statusStyle(status) {
  return (
    STATUS_STYLES[status] ||
    "bg-gray-100 text-gray-700 ring-gray-500/20 dark:bg-white/[0.06] dark:text-zinc-300 dark:ring-white/[0.12]"
  );
}

export const DOC_TYPE_LABELS = {
  invoice: "Invoice",
  purchase_order: "Purchase Order",
  goods_receipt: "Goods Receipt",
  expense_receipt: "Expense Receipt",
  sales_invoice: "Sales Invoice",
  sales_report: "Sales Report",
  bank_statement: "Bank Statement",
  inventory_sheet: "Inventory Sheet",
  unknown: "Unknown",
};
