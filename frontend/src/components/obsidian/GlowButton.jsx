import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";

const VARIANT_CLASSES = {
  primary:
    "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-[9px] px-5 py-2.5 text-[14px] font-medium text-white select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505] disabled:opacity-60 disabled:cursor-not-allowed",
  secondary:
    "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-[9px] border border-white/[0.14] bg-white/[0.06] px-5 py-2.5 text-[14px] font-medium text-white/90 backdrop-blur-md select-none cursor-pointer hover:bg-white/[0.11] hover:border-white/[0.24] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505] disabled:opacity-60 disabled:cursor-not-allowed",
  ghost:
    "group relative inline-flex items-center justify-center gap-2 rounded-[9px] px-4 py-2 text-[14px] font-medium text-neutral-300 select-none cursor-pointer hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:opacity-60 disabled:cursor-not-allowed",
};

const SIZE_CLASSES = {
  sm: "px-3.5 py-2 text-[13px] rounded-[8px]",
  md: "px-5 py-2.5 text-[14px] rounded-[9px]",
  lg: "px-6 py-3.5 text-[15px] rounded-[10px]",
};

const PRIMARY_STYLE = {
  background: "linear-gradient(135deg, #ff4d1a 0%, #e63900 55%, #d93000 100%)",
  boxShadow:
    "inset 0 1px 0 rgba(255, 244, 235, 0.36), inset 0 -1px 0 rgba(74, 18, 0, 0.35), 0 0 26px -6px rgba(255, 69, 0, 0.55), 0 8px 22px -10px rgba(230, 57, 0, 0.65)",
};

const MotionLink = motion.create(Link);

export function GlowButton({
  children,
  variant = "primary",
  size = "md",
  to,
  href,
  className,
  style,
  type = "button",
  disabled = false,
  ...rest
}) {
  const classes = cn(VARIANT_CLASSES[variant], SIZE_CLASSES[size], className);
  const mergedStyle =
    variant === "primary" ? { ...PRIMARY_STYLE, ...style } : style;

  const inner = (
    <>
      {variant === "primary" && (
        <>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background:
                "linear-gradient(135deg, #ff6230 0%, #ff4500 55%, #e63900 100%)",
              boxShadow:
                "inset 0 1px 0 rgba(255, 244, 235, 0.5), 0 0 36px -2px rgba(255, 69, 0, 0.8)",
            }}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-full w-[45%] rotate-[22deg] bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 transition-all duration-700 group-hover:translate-x-[360%] group-hover:opacity-100"
          />
        </>
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </>
  );

  const hoverAnim = disabled
    ? undefined
    : variant === "primary"
      ? {
          boxShadow:
            "inset 0 1px 0 rgba(255, 244, 235, 0.48), 0 0 38px -2px rgba(255, 69, 0, 0.78), 0 12px 30px -10px rgba(230, 57, 0, 0.85)",
          y: -1,
        }
      : { y: -1 };

  const tapAnim = disabled ? undefined : { scale: 0.98, y: 0 };

  if (to) {
    return (
      <MotionLink
        to={to}
        whileHover={hoverAnim}
        whileTap={tapAnim}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className={classes}
        style={mergedStyle}
        {...rest}
      >
        {inner}
      </MotionLink>
    );
  }

  if (href) {
    return (
      <motion.a
        href={href}
        whileHover={hoverAnim}
        whileTap={tapAnim}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className={classes}
        style={mergedStyle}
        {...rest}
      >
        {inner}
      </motion.a>
    );
  }

  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileHover={hoverAnim}
      whileTap={tapAnim}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className={classes}
      style={mergedStyle}
      {...rest}
    >
      {inner}
    </motion.button>
  );
}
