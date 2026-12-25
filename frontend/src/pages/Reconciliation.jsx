import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Play, ShieldCheck, AlertTriangle, XCircle, CheckCircle2 } from "lucide-react";
import { toast } from "react-toastify";

import { api } from "../lib/api";
import { Badge, Button, Card, EmptyState, PageHeader, TableSkeleton } from "../components/ui";
import { formatCurrency, formatDateTime } from "../lib/format";

const STATUS_ICON = {
  PASSED: CheckCircle2,
  NEEDS_REVIEW: AlertTriangle,
  FAILED: XCircle,
};
const STATUS_COLOR = {
  PASSED: "text-emerald-600 dark:text-emerald-400",
  NEEDS_REVIEW: "text-amber-600 dark:text-amber-400",
  FAILED: "text-rose-600 dark:text-rose-400",
};

function detailLines(details) {
  if (!details || typeof details !== "object") return [];
  const lines = [];
  if (details.reason) lines.push(details.reason);
  if (details.invoice_number) lines.push(`Invoice: ${details.invoice_number}`);
  if (details.vendor) lines.push(`Vendor: ${details.vendor}`);
  if (details.total != null) lines.push(`Amount: ${formatCurrency(details.total)}`);
  if (details.issues?.length) {
    for (const issue of details.issues) {
      lines.push(
        issue.type === "price_mismatch"
          ? `Price mismatch on PO ${issue.po_number}: PO ${formatCurrency(issue.po_total)} vs invoice ${formatCurrency(issue.invoice_total)} (diff ${formatCurrency(issue.difference)})`
          : issue.type === "missing_goods_receipt"
            ? "No goods receipt matched"
            : issue.type === "date_anomaly"
              ? issue.reason
              : JSON.stringify(issue)
      );
    }
  }
  if (details.count != null) lines.push(`${details.count} record(s)`);
  return lines.slice(0, 6);
}

export default function Reconciliation() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api("/reconciliation", { params: { limit: 200 } });
      setResults(res.data || []);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run() {
    setRunning(true);
    try {
      const res = await api("/reconciliation/run", { method: "POST", body: {} });
      setSummary(res.summary);
      toast.success(`Reconciliation complete: ${res.results.length} checks`);
      load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Reconciliation"
        subtitle="Three-way matching, duplicates, payments and tax consistency"
        actions={
          <Button onClick={run} loading={running}>
            <Play size={14} /> Run checks
          </Button>
        }
      />

      {/* Summary cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {[
          { key: "PASSED", label: "Passed", icon: CheckCircle2, color: "text-emerald-600 dark:text-emerald-400", bg: "border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/12" },
          { key: "NEEDS_REVIEW", label: "Needs review", icon: AlertTriangle, color: "text-amber-600 dark:text-amber-300", bg: "border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/12" },
          { key: "FAILED", label: "Failed", icon: XCircle, color: "text-rose-600 dark:text-rose-400", bg: "border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/12" },
        ].map((s) => {
          const count = summary ? summary[s.key] || 0 : results.filter((r) => r.status === s.key).length;
          return (
            <Card key={s.key} className="flex items-center gap-4 p-5 hover:border-orange-300 dark:hover:border-orange-500/35">
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${s.bg} ${s.color}`}>
                <s.icon size={20} />
              </div>
              <div>
                <p className="text-2xl font-semibold tracking-[-0.03em] text-gray-900 dark:text-white tabular-nums">
                  {count}
                </p>
                <p className="text-[12.5px] font-medium text-gray-500 dark:text-zinc-400">{s.label}</p>
              </div>
            </Card>
          );
        })}
      </div>

      {loading ? (
        <Card className="p-5"><TableSkeleton /></Card>
      ) : results.length === 0 ? (
        <EmptyState
          title="No reconciliation results"
          description="Run checks to compare invoices against purchase orders, goods receipts, payments and tax totals. Every finding includes evidence."
          action={
            <Button size="sm" onClick={run} loading={running}>
              <Play size={14} /> Run checks
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {results.map((r, i) => {
            const Icon = STATUS_ICON[r.status] || ShieldCheck;
            return (
              <motion.div
                key={r.id || i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.3) }}
                className="obsidian-no-css-transition"
              >
                <Card className="flex items-start gap-4 p-4 hover:border-orange-300 dark:hover:border-orange-500/35">
                  <Icon size={19} className={`mt-0.5 flex-shrink-0 ${STATUS_COLOR[r.status] || "text-orange-500"}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge status={r.status} />
                      <span className="text-[13.5px] font-semibold capitalize text-gray-900 dark:text-white">
                        {r.check_type?.replace(/_/g, " ")}
                      </span>
                      {r.details?.invoice_number && (
                        <span className="text-xs text-gray-500 dark:text-zinc-400">
                          #{r.details.invoice_number}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 space-y-0.5">
                      {detailLines(r.details).map((line, j) => (
                        <p key={j} className="text-[12.5px] text-gray-600 dark:text-zinc-400">
                          {line}
                        </p>
                      ))}
                    </div>
                  </div>
                  <span className="flex-shrink-0 text-[11.5px] text-gray-500 dark:text-zinc-400">
                    {formatDateTime(r.created_at)}
                  </span>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
