import type { CarCategory } from "@/lib/types";

interface CarVisualProps {
  category: CarCategory;
  accentColor: string;
  label?: string;
  className?: string;
}

export function CarVisual({
  category,
  accentColor,
  label,
  className = "h-44",
}: CarVisualProps) {
  return (
    <div
      className={`relative flex w-full items-center justify-center overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(135deg, ${accentColor}14 0%, ${accentColor}2e 100%)`,
      }}
    >
      <div
        className="absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-20 blur-2xl"
        style={{ backgroundColor: accentColor }}
      />
      <div
        className="absolute -bottom-8 -left-8 h-28 w-28 rounded-full opacity-15 blur-2xl"
        style={{ backgroundColor: accentColor }}
      />

      <svg
        viewBox="0 0 280 120"
        className="relative z-10 w-4/5 max-w-[240px] drop-shadow-sm"
        aria-hidden="true"
      >
        <ellipse cx="140" cy="98" rx="108" ry="8" fill="#0f172a" opacity="0.12" />
        {category === "SUV" || category === "Van" ? (
          <path
            d="M36 78 L42 54 Q46 44 58 43 L92 40 L112 24 Q118 20 128 20 L204 20 Q218 20 224 32 L236 52 L248 56 Q254 58 254 66 L254 78 Q254 84 246 84 L42 84 Q34 84 36 78 Z"
            fill={accentColor}
          />
        ) : (
          <path
            d="M28 78 L36 56 Q42 46 54 44 L86 42 L114 24 Q124 19 138 19 L186 19 Q200 19 210 28 L228 46 L250 54 Q256 57 256 66 L256 78 Q256 84 248 84 L36 84 Q26 84 28 78 Z"
            fill={accentColor}
          />
        )}
        <path
          d={
            category === "SUV" || category === "Van"
              ? "M102 42 L118 27 L198 27 Q208 27 214 35 L220 42 Z"
              : "M98 42 L120 26 L184 26 Q195 26 204 34 L214 42 Z"
          }
          fill="#e2e8f0"
          opacity="0.92"
        />
        <line
          x1="154"
          y1="26"
          x2="154"
          y2="42"
          stroke={accentColor}
          strokeWidth="3"
        />
        <rect x="236" y="54" width="14" height="6" rx="3" fill="#fef9c3" />
        <rect x="34" y="56" width="10" height="5" rx="2.5" fill="#fca5a5" />
        <circle cx="80" cy="84" r="17" fill="#0f172a" />
        <circle cx="80" cy="84" r="8" fill="#cbd5e1" />
        <circle cx="206" cy="84" r="17" fill="#0f172a" />
        <circle cx="206" cy="84" r="8" fill="#cbd5e1" />
      </svg>

      {label ? (
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm backdrop-blur">
          {label}
        </span>
      ) : null}
    </div>
  );
}
