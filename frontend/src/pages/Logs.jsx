import React, { useEffect, useState } from "react";
import { ScrollText, RefreshCw } from "lucide-react";
import { toast } from "react-toastify";

import { api } from "../lib/api";
import { Button, Card, EmptyState, PageHeader, TableSkeleton } from "../components/ui";
import { formatDateTime } from "../lib/format";

const ACTION_LABELS = {
  "document.upload": "Document uploaded",
  "document.confirm": "Document confirmed",
  "business.onboard": "Business onboarded",
};

function actionLabel(a) {
  if (ACTION_LABELS[a]) return ACTION_LABELS[a];
  return a.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function Logs() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await api("/business/audit", { params: { limit: 200 } });
      setRows(res.data || []);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity Logs"
        subtitle="Audit trail of everything that happened in your workspace"
        actions={
          <Button variant="secondary" size="sm" onClick={load}>
            <RefreshCw size={14} className={loading ? "animate-spin text-orange-500" : ""} />
            Refresh
          </Button>
        }
      />

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><TableSkeleton rows={8} /></div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={ScrollText}
              title="No activity yet"
              description="Uploads, confirmations and workspace changes will appear here as an audit trail."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13.5px]">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-left text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400">
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/[0.06]">
                {rows.map((r) => (
                  <tr key={r.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.03]">
                    <td className="whitespace-nowrap px-4 py-3 text-[12px] text-gray-500 dark:text-zinc-400 tabular-nums">
                      {formatDateTime(r.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {actionLabel(r.action)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-zinc-400">
                      {r.entity_type
                        ? `${r.entity_type}${r.entity_id ? ` · ${String(r.entity_id).slice(0, 8)}` : ""}`
                        : "—"}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-[12px] text-gray-500 dark:text-zinc-400">
                      {r.metadata && Object.keys(r.metadata).length
                        ? Object.entries(r.metadata)
                            .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`)
                            .join(" · ")
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
