"use client";

/**
 * Custom playful-architectural logo for `etch`:
 * Chamfered stamp plate etched by a diagonal chisel stroke,
 * hollow commit ring, and a warm amber/vermilion lit commit spark.
 */
export function EtchLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 38 38"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Offset physical drop-plate shadow */}
      <path
        d="M7 8.5C7 7.67 7.67 7 8.5 7H27L34 14V32.5C34 33.33 33.33 34 32.5 34H8.5C7.67 34 7 33.33 7 32.5V8.5Z"
        fill="var(--accent)"
        fillOpacity="0.28"
      />
      {/* Main chamfered stamp plate */}
      <path
        d="M4.5 6C4.5 5.17 5.17 4.5 6 4.5H24.5L31.5 11.5V30C31.5 30.83 30.83 31.5 30 31.5H6C5.17 31.5 4.5 30.83 4.5 30V6Z"
        fill="var(--logo-plate)"
        stroke="var(--logo-stroke)"
        strokeWidth="1.8"
      />
      {/* Folded corner notch */}
      <path
        d="M24.5 4.5V11.5H31.5"
        stroke="var(--logo-stroke)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Etched diagonal stroke */}
      <path
        d="M11.5 24L22.5 13"
        stroke="var(--logo-ink)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Baseline tick */}
      <path
        d="M16 24.5H24.5"
        stroke="var(--logo-ink)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.4"
      />
      {/* Origin ring node */}
      <circle
        cx="11.2"
        cy="24.2"
        r="2.8"
        fill="var(--logo-plate)"
        stroke="var(--logo-ink)"
        strokeWidth="2"
      />
      {/* Warm vermilion commit spark */}
      <circle cx="23.4" cy="12.2" r="3.2" fill="var(--accent)" />
      <circle cx="23.4" cy="12.2" r="1.1" fill="var(--brass)" />
    </svg>
  );
}
