import React from "react";
import { cn } from "../../lib/utils";

export function BrandMark({ className, size = "md", wordmark = true, tone = "dark" }) {
  const isAuto = tone === "auto";
  const iconBox =
    size === "sm"
      ? "h-7 w-7 rounded-[7px]"
      : size === "lg"
        ? "h-9 w-9 rounded-[10px]"
        : "h-8 w-8 rounded-[8px]";

  const textSize =
    size === "sm"
      ? "text-[16px]"
      : size === "lg"
        ? "text-[20px]"
        : "text-[17px]";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "relative flex items-center justify-center border",
          isAuto
            ? "border-gray-900/15 bg-gray-900 dark:border-white/15 dark:bg-[#120d0c]"
            : "border-white/15 bg-[#120d0c]",
          iconBox
        )}
        style={{
          boxShadow:
            "inset 0 1px 0 rgba(255,244,235,0.22), 0 0 20px -6px rgba(255,69,0,0.5)",
        }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{
            background:
              "radial-gradient(80% 80% at 50% 0%, rgba(255,107,43,0.32), transparent 70%)",
          }}
        />
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden
          className="relative"
        >
          <defs>
            <linearGradient id="ds-ember" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fff4eb" />
              <stop offset="42%" stopColor="#ff6b2b" />
              <stop offset="100%" stopColor="#d93000" />
            </linearGradient>
          </defs>
          <path
            d="M5 4.5C5 3.67 5.67 3 6.5 3H13.6C14 3 14.38 3.16 14.66 3.44L18.56 7.34C18.84 7.62 19 8 19 8.4V19.5C19 20.33 18.33 21 17.5 21H6.5C5.67 21 5 20.33 5 19.5V4.5Z"
            stroke="rgba(255,255,255,0.88)"
            strokeWidth="1.6"
          />
          <path
            d="M14 3.5V7.5C14 8.05 14.45 8.5 15 8.5H18.5"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="1.4"
          />
          <path
            d="M8.5 13H15.5"
            stroke="url(#ds-ember)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M8.5 16.5H12.5"
            stroke="rgba(255,107,43,0.65)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {wordmark && (
        <span
          className={cn(
            "font-semibold tracking-[-0.03em] leading-none",
            isAuto ? "text-gray-900 dark:text-white" : "text-white",
            textSize
          )}
        >
          DocuScan
        </span>
      )}
    </span>
  );
}
