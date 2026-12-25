import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Search, Download, Trash2, Pencil, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "react-toastify";

import { api, apiBlob } from "../lib/api";
import { Button, Card, EmptyState, Input, Modal, PageHeader, Select, TableSkeleton, Textarea } from "./ui";

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Config-driven CRUD page — fully theme-aware (Light ↔ Obsidian Dark).
 */
export default function CrudPage({ config }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const limit = 15;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit, q: q || undefined };
      if (config.dateField) {
        params.from = from || undefined;
        params.to = to || undefined;
      }
      const res = await api(config.endpoint, { params });
      setRows(res.data || []);
      setTotal(res.pagination?.total || 0);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [config.endpoint, config.dateField, page, q, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (searchParams.get("create") === "1") {
      openCreate();
      const next = new URLSearchParams(searchParams);
      next.delete("create");
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  function openCreate() {
    setEditing(null);
    const initial = {};
    for (const f of config.fields) {
      initial[f.name] = f.type === "select" ? (f.options?.[0]?.value ?? "") : "";
    }
    setForm(initial);
    setModalOpen(true);
  }

  function openEdit(row) {
    setEditing(row);
    const initial = {};
    for (const f of config.fields) {
      initial[f.name] = row[f.name] ?? (f.type === "select" ? (f.options?.[0]?.value ?? "") : "");
    }
    setForm(initial);
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {};
      for (const f of config.fields) {
        let v = form[f.name];
        if (v === "" || v === undefined) v = null;
        if (f.type === "number" && v !== null) v = Number(v);
        payload[f.name] = v;
      }
      if (editing) {
        await api(`${config.endpoint}/${editing.id}`, { method: "PATCH", body: payload });
        toast.success("Updated");
      } else {
        await api(config.endpoint, { method: "POST", body: payload });
        toast.success("Created");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row) {
    if (!window.confirm(`Delete this ${config.title.replace(/s$/, "")}?`)) return;
    setDeleting(row.id);
    try {
      await api(`${config.endpoint}/${row.id}`, { method: "DELETE" });
      toast.success("Deleted");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  }

  async function handleExport() {
    try {
      const blob = await apiBlob(`/analytics/report/${config.exportType}.csv`);
      downloadBlob(blob, `${config.exportType}-${Date.now()}.csv`);
    } catch (err) {
      toast.error(err.message || "Export failed");
    }
  }

  const pages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <PageHeader
        title={config.title}
        subtitle={config.subtitle}
        actions={
          <>
            {config.exportType && (
              <Button variant="secondary" size="sm" onClick={handleExport}>
                <Download size={14} /> Export CSV
              </Button>
            )}
            <Button size="sm" onClick={openCreate}>
              <Plus size={14} /> {config.createLabel || "Add New"}
            </Button>
          </>
        }
      />

      {/* Filters */}
      <Card className="mb-4 flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-500"
          />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder={config.searchPlaceholder || "Search..."}
            className="w-full rounded-[10px] border border-gray-200 bg-gray-100 py-2 pl-10 pr-3 text-[13.5px] text-gray-900 placeholder:text-gray-400 focus:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-zinc-500 dark:focus:bg-white/[0.06]"
          />
        </div>
        {config.dateField && (
          <>
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
              className="rounded-[10px] border border-gray-200 bg-gray-100 px-3 py-2 text-[13px] text-gray-900 focus:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
            />
            <span className="text-xs text-gray-500 dark:text-zinc-400">to</span>
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
              className="rounded-[10px] border border-gray-200 bg-gray-100 px-3 py-2 text-[13px] text-gray-900 focus:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
            />
          </>
        )}
        {config.headerExtra}
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><TableSkeleton /></div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title={config.emptyTitle || `No ${config.title.toLowerCase()} yet`}
              description={config.emptyDesc || "Add your first record or import documents to populate this view."}
              action={
                <Button size="sm" onClick={openCreate}>
                  <Plus size={14} /> {config.createLabel || "Add New"}
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13.5px]">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-left dark:border-white/10 dark:bg-white/[0.03]">
                  {config.columns.map((c) => (
                    <th
                      key={c.key}
                      className={`px-4 py-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-zinc-400 ${c.className || ""}`}
                    >
                      {c.label}
                    </th>
                  ))}
                  <th className="w-24 px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/[0.06]">
                {rows.map((row, idx) => (
                  <motion.tr
                    key={row.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(idx * 0.02, 0.2) }}
                    className="obsidian-no-css-transition text-gray-700 transition-colors hover:bg-gray-50 dark:text-zinc-300 dark:hover:bg-white/[0.03]"
                  >
                    {config.columns.map((c) => (
                      <td key={c.key} className={`px-4 py-3 ${c.className || ""}`}>
                        {c.render ? c.render(row) : row[c.key] ?? "—"}
                      </td>
                    ))}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          className="rounded-lg p-1.5 text-gray-400 hover:bg-orange-50 hover:text-orange-600 dark:text-zinc-400 dark:hover:bg-orange-500/12 dark:hover:text-orange-400"
                          title="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          disabled={deleting === row.id}
                          className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-500/12 dark:hover:text-rose-300"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {total > limit && (
          <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 dark:border-white/10">
            <p className="text-xs text-gray-500 dark:text-zinc-400">
              Page <span className="font-semibold text-gray-900 dark:text-white">{page}</span> of {pages} · {total} records
            </p>
            <div className="flex gap-1.5">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft size={14} />
              </Button>
              <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Create/Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? `Edit ${config.title.replace(/s$/, "")}`
            : config.createLabel || `New ${config.title.replace(/s$/, "")}`
        }
        wide={config.fields.length > 6}
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {config.fields.map((f) => (
            <div key={f.name} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
              {f.type === "select" ? (
                <Select
                  label={f.label}
                  value={form[f.name] ?? ""}
                  onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                  required={f.required}
                >
                  <option value="">Select...</option>
                  {(f.options || []).map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </Select>
              ) : f.type === "textarea" ? (
                <Textarea
                  label={f.label}
                  rows={2}
                  value={form[f.name] ?? ""}
                  onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                />
              ) : (
                <Input
                  label={f.label}
                  type={f.type || "text"}
                  step={f.step}
                  required={f.required}
                  value={form[f.name] ?? ""}
                  onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                />
              )}
            </div>
          ))}
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Save Changes" : "Create"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
