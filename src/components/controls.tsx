"use client";

import type { ReactNode } from "react";
import { useT } from "./LocaleProvider";

export function Chip({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
        active
          ? "border-brand bg-brand text-white shadow-sm"
          : "border-border bg-surface text-text hover:border-brand/40 hover:bg-brand-soft/40"
      }`}
    >
      {children}
      {count !== undefined && <span className={`tabular font-medium ${active ? "text-white/75" : "text-muted"}`}>{count}</span>}
    </button>
  );
}

export function Select<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-9 appearance-none rounded-full border border-border bg-surface pl-3.5 pr-8 text-[13px] font-semibold text-text outline-none focus:border-brand"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-muted" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </label>
  );
}

export function StockPill({ inStock, compact = false }: { inStock: boolean; compact?: boolean }) {
  const { t } = useT();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"} ${
        inStock ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"
      }`}
    >
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${inStock ? "bg-ok" : "bg-bad"}`} />
      {inStock ? t.inStock : t.outOfStock}
    </span>
  );
}

/** Highlights each query word inside `text`. */
export function Highlight({ text, query }: { text: string; query: string }) {
  const words = query
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return <>{text}</>;
  const parts = text.split(new RegExp(`(${words.join("|")})`, "ig"));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded-[3px] bg-accent-soft text-text">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}
