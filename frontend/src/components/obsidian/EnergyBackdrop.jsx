import React from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";

/**
 * Full-bleed obsidian converging fiery red-orange light-streak backdrop.
 * Showcases high-resolution converging fiber-optic artwork layered with
 * subtle breathing ember glow, horizontal horizon sheen, fine film grain,
 * and seamless obsidian edge vignettes.
 */
export function EnergyBackdrop({
  imageSrc,
  variant = "hero", // "hero" | "auth"
  className,
}) {
  const isHero = variant === "hero";

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden bg-[#050505]",
        className
      )}
    >
      {/* Layer 1: High-res converging light-streak artwork */}
      {imageSrc && (
        <motion.img
          src={imageSrc}
          alt=""
          initial={{ scale: 1.04, opacity: 0.9 }}
          animate={{ scale: [1.01, 1.045, 1.01], opacity: [0.9, 1, 0.9] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className={cn(
            "obsidian-no-css-transition absolute inset-0 h-full w-full object-cover select-none",
            isHero ? "object-[50%_54%]" : "object-[42%_50%]"
          )}
        />
      )}

      {/* Layer 2: Breathing deep crimson & vermilion ambient bloom */}
      <div
        className="obsidian-ember-breath absolute inset-0"
        style={{
          background: isHero
            ? "radial-gradient(58% 36% at 50% 56%, rgba(255,69,0,0.28) 0%, rgba(230,57,0,0.14) 30%, rgba(74,18,0,0.22) 56%, transparent 82%)"
            : "radial-gradient(88% 58% at 38% 53%, rgba(255,69,0,0.28) 0%, rgba(230,57,0,0.14) 36%, rgba(74,18,0,0.22) 64%, transparent 88%)",
          mixBlendMode: "screen",
        }}
      />

      {/* Layer 3: Subtle white-hot focal flare pulse at the horizon */}
      <motion.div
        className="obsidian-no-css-transition absolute inset-0"
        animate={{ opacity: [0.55, 0.9, 0.55] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
        style={{
          background: isHero
            ? "radial-gradient(18% 5% at 50% 55.5%, rgba(255,244,235,0.48) 0%, rgba(255,107,43,0.28) 42%, transparent 100%)"
            : "radial-gradient(28% 10% at 33% 52%, rgba(255,244,235,0.42) 0%, rgba(255,107,43,0.22) 45%, transparent 100%)",
          mixBlendMode: "screen",
        }}
      />

      {/* Layer 4: Fine architectural grid faded radially into obsidian */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.35) 1px, transparent 1px)",
          backgroundSize: "76px 76px",
          maskImage:
            "radial-gradient(ellipse 64% 52% at 50% 38%, black 18%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 64% 52% at 50% 38%, black 18%, transparent 100%)",
        }}
      />

      {/* Layer 5: Delicate optical film grain */}
      <div className="obsidian-grain absolute inset-0 opacity-[0.032] mix-blend-overlay" />

      {/* Layer 6: Seamless obsidian top/bottom/side vignettes */}
      <div
        className="absolute inset-0"
        style={{
          background: isHero
            ? "linear-gradient(180deg, rgba(5,5,5,0.72) 0%, rgba(5,5,5,0.34) 26%, rgba(5,5,5,0.06) 50%, rgba(5,5,5,0.58) 78%, #050505 100%)"
            : "linear-gradient(180deg, rgba(5,5,5,0.68) 0%, rgba(5,5,5,0.18) 42%, rgba(5,5,5,0.78) 100%)",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 92% 84% at 50% 50%, transparent 50%, rgba(5,5,5,0.68) 100%)",
        }}
      />
    </div>
  );
}

/**
 * Soft radial fiery orange glow emerging from the bottom edge of the closing CTA banner.
 */
export function BottomEmberGlow({ className }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div
        className="obsidian-ember-breath absolute inset-x-0 bottom-[-48%] h-[140%]"
        style={{
          background:
            "radial-gradient(56% 52% at 50% 90%, rgba(255,244,235,0.36) 0%, rgba(255,107,43,0.44) 18%, rgba(255,69,0,0.3) 38%, rgba(74,18,0,0.24) 60%, transparent 82%)",
        }}
      />
      <div
        className="absolute inset-x-[10%] bottom-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(255,69,0,0.65), rgba(255,244,235,0.9), rgba(255,69,0,0.65), transparent)",
          boxShadow: "0 0 26px 2px rgba(255,69,0,0.58)",
        }}
      />
      <div className="obsidian-grain absolute inset-0 opacity-[0.03] mix-blend-overlay" />
    </div>
  );
}
