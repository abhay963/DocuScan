import React, { useRef, useState } from "react";
import { cn } from "../../lib/utils";

export function SpotlightCard({
  children,
  className,
  innerClassName,
  featured = false,
  spotlightColor = "rgba(255, 69, 0, 0.16)",
  borderGlow = "rgba(255, 69, 0, 0.55)",
  as: Tag = "div",
  ...rest
}) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [hovering, setHovering] = useState(false);

  function handleMove(e) {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  }

  return (
    <Tag
      ref={ref}
      onMouseMove={handleMove}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      className={cn(
        "group relative rounded-2xl border bg-[#0e0c0c]/90 overflow-hidden transition-[border-color,box-shadow,transform] duration-300",
        featured
          ? "border-[#ff4500]/40 shadow-[0_0_50px_-20px_rgba(255,69,0,0.45)]"
          : "border-white/[0.08] hover:border-[rgba(255,69,0,0.35)]",
        className
      )}
      {...rest}
    >
      {/* Persistent top hairline sheen */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{
          background: featured
            ? "linear-gradient(90deg, transparent, rgba(255,107,43,0.9), rgba(255,244,235,0.6), rgba(255,107,43,0.9), transparent)"
            : "linear-gradient(90deg, transparent, rgba(255,255,255,0.14), transparent)",
        }}
      />

      {/* Featured subtle ambient ember wash */}
      {featured && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-20 h-48"
          style={{
            background:
              "radial-gradient(60% 80% at 50% 0%, rgba(255,69,0,0.22), rgba(74,18,0,0.08) 55%, transparent 80%)",
          }}
        />
      )}

      {/* Interactive surface spotlight */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: hovering ? 1 : 0,
          background: `radial-gradient(320px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 72%)`,
        }}
      />

      {/* Interactive crisp 1px border spotlight */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] p-px transition-opacity duration-300"
        style={{
          opacity: hovering ? 1 : 0,
          background: `radial-gradient(240px circle at ${pos.x}px ${pos.y}px, ${borderGlow}, transparent 68%)`,
          WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
        }}
      />

      <div className={cn("relative z-10 h-full", innerClassName)}>
        {children}
      </div>
    </Tag>
  );
}
