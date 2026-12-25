import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud, Loader2, CheckCircle2, XCircle, FileText,
  ChevronDown, ChevronUp, Trash2, Eye, ScanSearch, BrainCircuit,
  ShieldCheck, Save, FileUp, Sparkles,
} from "lucide-react";

import { useUploads } from "../lib/uploads";
import { formatFileSize } from "../lib/format";

const STAGES = [
  { key: "uploading", label: "Uploading", icon: FileUp },
  { key: "queued", label: "Queued", icon: UploadCloud },
  { key: "extracting", label: "Extracting text", icon: ScanSearch },
  { key: "ai_understanding", label: "AI understanding", icon: BrainCircuit },
  { key: "validating", label: "Validating", icon: ShieldCheck },
  { key: "done", label: "Saving results", icon: Save },
];

function stageIndex(stage, status) {
  if (status === "done" || status === "failed") return STAGES.length;
  const i = STAGES.findIndex((s) => s.key === stage);
  return i === -1 ? 1 : i;
}

function JobCard({ job }) {
  const { dismiss } = useUploads();
  const active = job.status === "uploading" || job.status === "processing";
  const idx = job.status === "failed" ? -1 : stageIndex(job.stage, job.status);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.97 }}
      className="obsidian-no-css-transition overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/10 dark:bg-[#120e0e]"
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-3.5 py-2.5">
        <div
          className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border ${
            job.status === "failed"
              ? "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/12 dark:text-rose-400"
              : job.status === "done"
                ? "border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/30 dark:bg-emerald-500/12 dark:text-emerald-400"
                : "border-orange-200 bg-orange-50 text-orange-600 dark:border-[#ff4500]/30 dark:bg-[#ff4500]/12 dark:text-orange-400"
          }`}
        >
          {job.status === "done" ? (
            <CheckCircle2 size={15} />
          ) : job.status === "failed" ? (
            <XCircle size={15} />
          ) : (
            <FileText size={15} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-semibold text-gray-900 dark:text-white">
            {job.fileName}
          </p>
          <p className="text-[10.5px] text-gray-500 dark:text-zinc-400">
            {formatFileSize(job.fileSize)}
            {job.status === "processing" && job.stage
              ? ` · ${STAGES[Math.max(0, idx)]?.label || "Processing"}`
              : ""}
          </p>
        </div>
        {job.status === "done" && job.docId && (
          <Link
            to={`/app/documents/${job.docId}`}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-orange-50 hover:text-orange-600 dark:text-zinc-400 dark:hover:bg-orange-500/12 dark:hover:text-orange-400"
            title="View document"
          >
            <Eye size={14} />
          </Link>
        )}
        <button
          type="button"
          onClick={() => dismiss(job.id)}
          className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
          title="Dismiss"
        >
          <Trash2 size={13} />
        </button>
      </div>

      {/* Progress / stages */}
      {active || job.status === "failed" ? (
        <div className="border-t border-gray-100 px-3.5 py-3 dark:border-white/[0.08]">
          {job.status === "failed" ? (
            <p className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
              {job.error || "Processing failed"}
            </p>
          ) : job.status === "uploading" ? (
            <div>
              <div className="mb-1.5 flex justify-between text-[10.5px] font-medium">
                <span className="text-gray-500 dark:text-zinc-400">Uploading…</span>
                <span className="text-orange-600 dark:text-orange-400">{job.progress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-white/[0.08]">
                <motion.div
                  className="obsidian-no-css-transition h-full rounded-full"
                  style={{
                    background: "linear-gradient(90deg, #e63900 0%, #ff6b2b 75%, #fff4eb 100%)",
                  }}
                  animate={{ width: `${job.progress}%` }}
                  transition={{ ease: "easeOut", duration: 0.3 }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              {STAGES.map((s, i) => {
                const done = i < idx;
                const current = i === idx;
                const isFinal =
                  s.key === "done" &&
                  job.docStatus &&
                  ["extracted", "needs_review", "confirmed"].includes(job.docStatus);
                const stageDone = done || isFinal;
                return (
                  <div key={s.key} className="flex items-center gap-2">
                    <div
                      className={`flex h-[18px] w-[18px] items-center justify-center rounded-full ${
                        stageDone
                          ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
                          : current
                            ? "bg-orange-500 text-white"
                            : "bg-gray-100 text-gray-400 dark:bg-white/[0.06] dark:text-zinc-500"
                      }`}
                    >
                      {stageDone ? (
                        <CheckCircle2 size={11} />
                      ) : current ? (
                        <Loader2 size={10} className="animate-spin" />
                      ) : (
                        <s.icon size={9} />
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-medium ${
                        stageDone
                          ? "text-gray-500 dark:text-zinc-400"
                          : current
                            ? "text-gray-900 dark:text-white"
                            : "text-gray-400 dark:text-zinc-500"
                      }`}
                    >
                      {s.label}
                      {current && <span className="animate-pulse">…</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : job.status === "done" ? (
        <div className="flex items-center gap-2 border-t border-emerald-200/70 bg-emerald-50/70 px-3.5 py-2.5 dark:border-emerald-500/15 dark:bg-emerald-500/[0.06]">
          <Sparkles size={13} className="text-emerald-600 dark:text-emerald-400" />
          <p className="flex-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            {job.docStatus === "needs_review"
              ? "Processed — needs your review"
              : "Processed successfully"}
            {job.confidence != null && ` · ${Math.round(job.confidence * 100)}% confidence`}
          </p>
          {job.docId && (
            <Link
              to={`/app/documents/${job.docId}`}
              className="text-[11px] font-semibold text-emerald-700 underline underline-offset-2 dark:text-emerald-300"
            >
              Review
            </Link>
          )}
        </div>
      ) : null}
    </motion.div>
  );
}

export default function UploadDock() {
  const { jobs, minimized, setMinimized, clearFinished } = useUploads();
  const [open, setOpen] = useState(false);
  const active = jobs.filter((j) => j.status === "uploading" || j.status === "processing").length;
  const finished = jobs.filter((j) => ["done", "failed"].includes(j.status)).length;

  if (jobs.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[340px] max-w-[calc(100vw-2rem)]">
      <AnimatePresence>
        {open && !minimized && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="obsidian-no-css-transition mb-3 max-h-[60vh] space-y-2 overflow-y-auto rounded-2xl border border-gray-200 bg-gray-50/95 p-2.5 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#0d0a0a]/95 dark:shadow-[0_28px_70px_-16px_rgba(0,0,0,0.92)]"
          >
            <div className="flex items-center justify-between px-1.5 pt-0.5">
              <p className="text-[11.5px] font-semibold text-gray-800 dark:text-zinc-200">
                Uploads {active > 0 && <span className="text-orange-600 dark:text-orange-400">· {active} active</span>}
              </p>
              {finished > 0 && (
                <button
                  type="button"
                  onClick={clearFinished}
                  className="text-[11px] font-medium text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white"
                >
                  Clear finished
                </button>
              )}
            </div>
            <AnimatePresence>
              {jobs.map((j) => (
                <JobCard key={j.id} job={j} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dock toggle bar */}
      <motion.button
        type="button"
        layout
        onClick={() => (minimized ? setMinimized(false) : setOpen((o) => !o))}
        className="obsidian-no-css-transition flex w-full items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-left shadow-xl hover:border-orange-300 dark:border-white/10 dark:bg-[#120e0e]/95 dark:shadow-[0_20px_50px_-16px_rgba(0,0,0,0.9),0_0_30px_-14px_rgba(255,69,0,0.35)] dark:hover:border-orange-500/35"
      >
        <div
          className="relative flex h-9 w-9 items-center justify-center rounded-xl text-white"
          style={{
            background: "linear-gradient(135deg, #ff4d1a 0%, #d93000 100%)",
            boxShadow: "inset 0 1px 0 rgba(255,244,235,0.35)",
          }}
        >
          {active > 0 ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <CheckCircle2 size={16} className="text-[#fff4eb]" />
          )}
          {active > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-white bg-gray-900 px-1 text-[9px] font-bold text-white dark:border-[#120e0e] dark:bg-[#fff4eb] dark:text-[#d93000]">
              {active}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-semibold text-gray-900 dark:text-white">
            {active > 0 ? `${active} document${active > 1 ? "s" : ""} processing` : "Uploads"}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-zinc-400">
            {active > 0
              ? "Processing in background — keep working"
              : `${jobs.length} total · ${finished} finished`}
          </p>
        </div>
        {minimized ? (
          <ChevronUp size={16} className="text-gray-400 dark:text-zinc-400" />
        ) : (
          <ChevronDown size={16} className="text-gray-400 dark:text-zinc-400" />
        )}
      </motion.button>
    </div>
  );
}
