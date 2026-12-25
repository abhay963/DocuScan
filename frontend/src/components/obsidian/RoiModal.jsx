import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Calculator, ArrowRight } from "lucide-react";
import { GlowButton } from "./GlowButton";

export function RoiModal({ open, onClose, ctaTo = "/register", ctaLabel = "Start Free" }) {
  const [docsPerMonth, setDocsPerMonth] = useState(1200);
  const [minutesPerDoc, setMinutesPerDoc] = useState(7);
  const [hourlyRate, setHourlyRate] = useState(450);

  const hoursSaved = Math.round((docsPerMonth * minutesPerDoc * 0.84) / 60);
  const monthlySavings = Math.round(hoursSaved * hourlyRate);
  const annualSavings = monthlySavings * 12;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="roi-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0e0c0c] p-6 sm:p-7 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95),0_0_60px_-24px_rgba(255,69,0,0.4)]"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(255,107,43,0.85), rgba(255,244,235,0.6), rgba(255,107,43,0.85), transparent)",
              }}
            />

            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#ff6b2b]">
                  <Calculator size={13} /> ROI Estimator
                </span>
                <h3
                  id="roi-modal-title"
                  className="mt-1.5 text-[22px] font-semibold tracking-[-0.02em] text-white"
                >
                  Estimate your automation savings
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close ROI calculator"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04] text-neutral-300 hover:bg-white/[0.1] hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <div className="mb-2 flex justify-between text-[13px]">
                  <span className="text-[#a3a3a3]">Documents per month</span>
                  <span className="font-semibold text-white">
                    {docsPerMonth.toLocaleString("en-IN")}
                  </span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={10000}
                  step={100}
                  value={docsPerMonth}
                  onChange={(e) => setDocsPerMonth(Number(e.target.value))}
                  className="obsidian-range w-full"
                />
              </div>

              <div>
                <div className="mb-2 flex justify-between text-[13px]">
                  <span className="text-[#a3a3a3]">Manual processing time / doc</span>
                  <span className="font-semibold text-white">{minutesPerDoc} min</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={20}
                  step={1}
                  value={minutesPerDoc}
                  onChange={(e) => setMinutesPerDoc(Number(e.target.value))}
                  className="obsidian-range w-full"
                />
              </div>

              <div>
                <div className="mb-2 flex justify-between text-[13px]">
                  <span className="text-[#a3a3a3]">Team cost per hour (₹)</span>
                  <span className="font-semibold text-white">₹{hourlyRate}</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={2000}
                  step={50}
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(Number(e.target.value))}
                  className="obsidian-range w-full"
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-[#ff4500]/25 bg-[#160c09] p-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#a3a3a3]">
                  Hours Saved / Month
                </p>
                <p className="mt-1 text-[26px] font-semibold tracking-[-0.03em] text-white">
                  {hoursSaved.toLocaleString("en-IN")} hrs
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#a3a3a3]">
                  Projected Annual Value
                </p>
                <p className="mt-1 text-[26px] font-semibold tracking-[-0.03em] text-[#ff6b2b]">
                  ₹{(annualSavings / 100000).toFixed(1)}L
                </p>
              </div>
            </div>

            <p className="mt-3 text-[11.5px] text-[#8a8a8a]">
              Based on 84% average manual-entry reduction across automated PDF, OCR, and Excel ingestion.
            </p>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <GlowButton variant="secondary" onClick={onClose}>
                Close
              </GlowButton>
              <GlowButton to={ctaTo} onClick={onClose}>
                {ctaLabel} <ArrowRight size={15} />
              </GlowButton>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
