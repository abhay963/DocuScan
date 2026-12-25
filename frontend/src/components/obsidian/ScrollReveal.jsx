import React from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";

export function ScrollReveal({
  children,
  className,
  delay = 0,
  y = 22,
  duration = 0.62,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn("obsidian-no-css-transition", className)}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeader({ eyebrow, title, subtitle, align = "center", className }) {
  return (
    <ScrollReveal
      className={cn(
        align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl text-left",
        className
      )}
    >
      {eyebrow && (
        <div
          className={cn(
            "mb-4 inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.03] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ff6b2b]",
            align === "center" && "mx-auto"
          )}
        >
          <span
            aria-hidden
            className="h-1.5 w-1.5 rounded-full bg-[#ff4500]"
            style={{ boxShadow: "0 0 10px #ff4500" }}
          />
          {eyebrow}
        </div>
      )}
      <h2 className="text-[clamp(1.9rem,4vw,3.15rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-4 text-[15px] leading-relaxed text-[#a3a3a3] sm:text-[16px]">
          {subtitle}
        </p>
      )}
    </ScrollReveal>
  );
}
