import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Inbox, Loader2 } from "lucide-react";
import { statusStyle } from "../lib/format";
import { cn } from "../lib/utils";

export function Card({ className = "", featured = false, children, ...props }) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border transition-colors",
        featured
          ? "border-orange-400/50 bg-white shadow-sm dark:border-[#ff4500]/40 dark:bg-[#120e0e] dark:shadow-[inset_0_1px_0_rgba(255,244,235,0.08),0_0_40px_-20px_rgba(255,69,0,0.45)]"
          : "border-gray-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:border-white/10 dark:bg-[#120e0e] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.03em] text-gray-900 dark:text-white sm:text-[27px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-[13.5px] text-gray-500 dark:text-zinc-400">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Badge({ status, children, className = "" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset",
        statusStyle(status),
        className
      )}
    >
      {children || String(status || "unknown").replace(/_/g, " ")}
    </span>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  children,
  disabled,
  ...props
}) {
  const variants = {
    primary: "obsidian-btn-primary border border-transparent",
    secondary:
      "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 hover:text-gray-900 dark:border-white/[0.14] dark:bg-white/[0.06] dark:text-white/90 dark:backdrop-blur-md dark:hover:border-white/[0.24] dark:hover:bg-white/[0.11] dark:hover:text-white",
    ghost:
      "border border-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white",
    danger:
      "border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/12 dark:text-rose-300 dark:hover:border-rose-500/45 dark:hover:bg-rose-500/20 dark:hover:text-rose-200",
    dark:
      "border border-transparent bg-gray-900 text-white hover:bg-gray-800 dark:border-white/[0.12] dark:bg-[#1a1414] dark:hover:border-orange-500/40",
  };
  const sizes = {
    sm: "rounded-[9px] px-3 py-1.5 text-[12.5px]",
    md: "rounded-[10px] px-4 py-2 text-[13.5px]",
    lg: "rounded-[10px] px-5 py-2.5 text-[14.5px]",
  };
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8f9fb] dark:focus-visible:ring-offset-[#090707] disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className
      )}
      {...props}
    >
      {loading && <Loader2 size={14} className="animate-spin" />}
      {children}
    </button>
  );
}

export function Input({ label, error, className = "", ...props }) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-[11.5px] font-medium text-gray-600 dark:text-zinc-300">
          {label}
        </span>
      )}
      <input
        className={cn(
          "w-full rounded-[10px] border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-[13.5px] text-gray-900 placeholder:text-gray-400 focus:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-zinc-500 dark:focus:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-55",
          error && "obsidian-input-error",
          className
        )}
        {...props}
      />
      {error && <span className="mt-1 block text-xs font-medium text-rose-500 dark:text-rose-400">{error}</span>}
    </label>
  );
}

export function Select({ label, children, className = "", ...props }) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-[11.5px] font-medium text-gray-600 dark:text-zinc-300">
          {label}
        </span>
      )}
      <select
        className={cn(
          "w-full rounded-[10px] border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-[13.5px] text-gray-900 focus:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-55",
          className
        )}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function Textarea({ label, className = "", ...props }) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-[11.5px] font-medium text-gray-600 dark:text-zinc-300">
          {label}
        </span>
      )}
      <textarea
        className={cn(
          "w-full rounded-[10px] border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-[13.5px] text-gray-900 placeholder:text-gray-400 focus:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-zinc-500 dark:focus:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-55",
          className
        )}
        rows={3}
        {...props}
      />
    </label>
  );
}

export function Modal({ open, onClose, title, children, wide = false }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="obsidian-no-css-transition fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm dark:bg-black/78 dark:backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "obsidian-no-css-transition relative max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#120e0e]/95 dark:shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95),0_0_50px_-24px_rgba(255,69,0,0.35)] dark:backdrop-blur-xl",
              wide ? "max-w-3xl" : "max-w-lg"
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 hidden h-px rounded-t-2xl dark:block"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(255,107,43,0.75), rgba(255,244,235,0.45), rgba(255,107,43,0.75), transparent)",
              }}
            />
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-gray-900 dark:text-white">
                {title}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:bg-white/[0.1] dark:hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center dark:border-white/[0.14] dark:bg-white/[0.02]">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-200 bg-orange-50 text-orange-600 dark:border-[#ff4500]/30 dark:bg-[#ff4500]/10 dark:text-orange-400">
        <Icon size={25} />
      </div>
      <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-gray-500 dark:text-zinc-400">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }) {
  return <div className={cn("skeleton-shimmer rounded-xl", className)} />;
}

export function TableSkeleton({ rows = 6 }) {
  return (
    <div className="space-y-2.5">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

export function Spinner({ className = "" }) {
  return <Loader2 size={18} className={cn("animate-spin text-orange-500", className)} />;
}

export function StatCard({ label, value, icon: Icon, hint, accent = "ember" }) {
  const accents = {
    ember: "bg-gray-100 text-gray-700 dark:bg-white/[0.06] dark:text-orange-400",
    indigo: "bg-gray-100 text-gray-700 dark:bg-white/[0.06] dark:text-orange-400",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/12 dark:text-emerald-400",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-500/12 dark:text-amber-300",
    rose: "bg-rose-50 text-rose-600 dark:bg-rose-500/12 dark:text-rose-400",
    sky: "bg-sky-50 text-sky-600 dark:bg-sky-500/12 dark:text-sky-300",
    violet: "bg-gray-100 text-gray-700 dark:bg-white/[0.06] dark:text-orange-400",
  };
  return (
    <Card className="p-5 transition-all hover:border-orange-300 dark:hover:border-orange-500/35">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-zinc-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-gray-900 dark:text-white tabular-nums">
            {value}
          </p>
          {hint && <p className="mt-1 text-[12px] text-gray-500 dark:text-zinc-400">{hint}</p>}
        </div>
        {Icon && (
          <div
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-xl",
              accents[accent] || accents.ember
            )}
          >
            <Icon size={18} />
          </div>
        )}
      </div>
    </Card>
  );
}
