import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  FileText,
  ArrowUpRight,
  Send,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

/* ------------------------------------------------------------------ */
/* 1. Live Extraction Preview                                          */
/* ------------------------------------------------------------------ */
const EXTRACTION_DOCS = [
  {
    name: "INV-2026-0842_ApexSupply.pdf",
    kind: "PDF · OCR",
    vendor: "Apex Industrial Supply",
    gstin: "27AABCU9603R1ZM",
    amount: "₹4,82,450",
    confidence: "99.4%",
  },
  {
    name: "Q4_Logistics_Ledger.xlsx",
    kind: "Excel · 48 rows",
    vendor: "Kestrel Freight Pvt Ltd",
    gstin: "29AADCK4120B1Z5",
    amount: "₹1,96,800",
    confidence: "99.8%",
  },
  {
    name: "Vendor_Receipt_Scan_19.jpg",
    kind: "Scan · Vision AI",
    vendor: "Meridian Cloud Services",
    gstin: "07AAACM3025E1Z8",
    amount: "₹74,200",
    confidence: "98.9%",
  },
];

export function ExtractionPreview() {
  const [idx, setIdx] = useState(0);
  const [progress, setProgress] = useState(24);

  useEffect(() => {
    const tick = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setIdx((i) => (i + 1) % EXTRACTION_DOCS.length);
          return 12;
        }
        return p + 4;
      });
    }, 150);
    return () => clearInterval(tick);
  }, []);

  const doc = EXTRACTION_DOCS[idx];

  return (
    <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#070606] p-4">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#ff4500]/25 bg-[#ff4500]/10 text-[#ff6b2b]">
            <FileText size={15} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-medium text-white">{doc.name}</p>
            <p className="text-[11px] text-[#8a8a8a]">{doc.kind}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-[#ff4500]/30 bg-[#ff4500]/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#ff8652]">
          {progress >= 96 ? "Extracted" : `${progress}%`}
        </span>
      </div>

      {/* Live glowing progress bar */}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
        <motion.div
          className="obsidian-no-css-transition h-full rounded-full"
          style={{
            width: `${progress}%`,
            background: "linear-gradient(90deg, #e63900 0%, #ff6b2b 70%, #fff4eb 100%)",
            boxShadow: "0 0 14px rgba(255,69,0,0.8)",
          }}
        />
      </div>

      {/* Extracted fields with subtle scanline */}
      <div className="relative mt-4 grid grid-cols-2 gap-2.5 overflow-hidden">
        <div
          aria-hidden
          className="obsidian-scanline pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-transparent via-[#ff4500]/12 to-transparent"
        />
        <AnimatePresence mode="wait">
          <motion.div
            key={doc.name}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="col-span-2 grid grid-cols-2 gap-2.5"
          >
            {[
              ["Vendor", doc.vendor],
              ["GSTIN", doc.gstin],
              ["Total Amount", doc.amount],
              ["AI Confidence", doc.confidence],
            ].map(([label, val]) => (
              <div
                key={label}
                className="rounded-lg border border-white/[0.06] bg-white/[0.025] px-3 py-2"
              >
                <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a8a8a]">
                  {label}
                </p>
                <p
                  className={
                    label === "AI Confidence"
                      ? "mt-0.5 text-[12.5px] font-semibold text-emerald-400"
                      : "mt-0.5 truncate text-[12.5px] font-medium text-white/95"
                  }
                >
                  {val}
                </p>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Three-Way Match / GST Verification Preview                       */
/* ------------------------------------------------------------------ */
const MATCH_ROWS = [
  {
    ref: "INV-0842 ↔ PO-1194",
    vendor: "Apex Industrial",
    gst: "GST Verified",
    status: "PASSED",
    diff: "₹0 variance",
  },
  {
    ref: "INV-0845 ↔ PO-1198",
    vendor: "Crestline Logistics",
    gst: "GST Verified",
    status: "PASSED",
    diff: "₹0 variance",
  },
  {
    ref: "INV-0849 ↔ PO-1201",
    vendor: "Northstar Packaging",
    gst: "Rate Mismatch",
    status: "REVIEW",
    diff: "+₹4,200 diff",
  },
];

export function ReconciliationPreview() {
  return (
    <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#070606] p-4">
      <div className="flex items-center justify-between pb-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#a3a3a3]">
          <ShieldCheck size={13} className="text-[#ff6b2b]" />
          3-Way Audit Engine
        </span>
        <span className="rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
          94.2% auto-matched
        </span>
      </div>

      {MATCH_ROWS.map((row, i) => (
        <motion.div
          key={row.ref}
          initial={{ opacity: 0, x: -8 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ delay: i * 0.1, duration: 0.4 }}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.025] px-3 py-2.5"
        >
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-white">{row.ref}</p>
            <p className="text-[11px] text-[#8a8a8a]">
              {row.vendor} · {row.diff}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="rounded-full border border-white/[0.09] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-neutral-300">
              {row.gst}
            </span>
            {row.status === "PASSED" ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                <CheckCircle2 size={10} /> Passed
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                <AlertTriangle size={10} /> Review
              </span>
            )}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Analytics Recharts Mini Preview                                  */
/* ------------------------------------------------------------------ */
const ANALYTICS_DATA = [
  { month: "Jul", value: 42 },
  { month: "Aug", value: 58 },
  { month: "Sep", value: 53 },
  { month: "Oct", value: 76 },
  { month: "Nov", value: 89 },
  { month: "Dec", value: 112 },
];

export function AnalyticsPreview() {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#070606] p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-[#8a8a8a]">
            Monthly Spend Processed
          </p>
          <p className="mt-0.5 text-[22px] font-semibold tracking-[-0.03em] text-white">
            ₹1.12 Cr
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#ff4500]/30 bg-[#ff4500]/10 px-2.5 py-1 text-[11px] font-semibold text-[#ff8652]">
          <TrendingUp size={12} /> +26.4%
        </span>
      </div>
      <div className="h-[155px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={ANALYTICS_DATA} margin={{ top: 6, right: 6, left: 6, bottom: 0 }}>
            <defs>
              <linearGradient id="obsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ff4500" stopOpacity={0.42} />
                <stop offset="65%" stopColor="#e63900" stopOpacity={0.08} />
                <stop offset="100%" stopColor="#050505" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#8a8a8a", fontSize: 11 }}
            />
            <Tooltip
              contentStyle={{
                background: "#120d0d",
                border: "1px solid rgba(255,69,0,0.35)",
                borderRadius: "10px",
                color: "#fff",
                fontSize: "12px",
              }}
              formatter={(v) => [`₹${v}L`, "Processed"]}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#ff6b2b"
              strokeWidth={2.2}
              fill="url(#obsAreaGrad)"
              activeDot={{ r: 4, fill: "#fff4eb", stroke: "#ff4500", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Interactive AI Finance Copilot Preview                           */
/* ------------------------------------------------------------------ */
const COPILOT_QA = [
  {
    prompt: "Duplicate invoices?",
    answer:
      "Flagged 2 potential duplicates totaling ₹84,600 from Northstar Packaging (INV-0849 & INV-0849-R). Held from payout batch.",
    tag: "2 alerts · ₹84.6k saved",
  },
  {
    prompt: "Top vendor this month?",
    answer:
      "Apex Industrial Supply leads Q4 spend at ₹14.8L (+11% MoM) across 19 verified GST invoices — all matched against POs.",
    tag: "19 invoices · 100% matched",
  },
  {
    prompt: "Low stock risks?",
    answer:
      "3 SKUs fall below reorder point within 9 days based on invoice velocity. Recommended restock PO drafted for review.",
    tag: "3 SKUs · Action ready",
  },
];

export function CopilotPreview() {
  const [selected, setSelected] = useState(0);
  const current = COPILOT_QA[selected];

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#070606] p-4">
      <div className="flex flex-wrap gap-1.5 border-b border-white/[0.06] pb-3">
        {COPILOT_QA.map((item, i) => (
          <button
            key={item.prompt}
            type="button"
            onClick={() => setSelected(i)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
              selected === i
                ? "border-[#ff4500]/50 bg-[#ff4500]/15 text-[#fff4eb]"
                : "border-white/[0.08] bg-white/[0.03] text-[#a3a3a3] hover:border-white/[0.18] hover:text-white"
            }`}
          >
            {item.prompt}
          </button>
        ))}
      </div>

      <div className="mt-3 space-y-2.5">
        <div className="ml-auto max-w-[82%] rounded-xl rounded-tr-sm border border-white/[0.08] bg-white/[0.05] px-3 py-2 text-[12px] text-white">
          {current.prompt}
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={current.prompt}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22 }}
            className="flex gap-2.5 rounded-xl rounded-tl-sm border border-[#ff4500]/20 bg-[#140c0a] p-3"
          >
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#ff4500]/20 text-[#ff6b2b]">
              <Sparkles size={13} />
            </span>
            <div>
              <p className="text-[12px] leading-relaxed text-neutral-200">
                {current.answer}
              </p>
              <span className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#ff8652]">
                {current.tag} <ArrowUpRight size={11} />
              </span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-lg border border-white/[0.08] bg-white/[0.025] px-3 py-2 text-[11.5px] text-[#737373]">
        <span>Ask about invoices, GST, cashflow...</span>
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#ff4500] text-white">
          <Send size={11} />
        </span>
      </div>
    </div>
  );
}
