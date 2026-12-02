import { intlLocale, type Locale } from "./i18n";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });

/** Rupee amounts in Latin digits with Indian grouping, the same in both languages (matches bills and packs). */
export function formatINR(value: number): string {
  return inr.format(value);
}

/** A price that may not be entered yet: "—" until it is. */
export function formatPrice(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : inr.format(value);
}

/** Sort helper: prices low → high (or high → low), products without a price last either way. */
export function comparePrice(a: number | null, b: number | null, dir: "asc" | "desc"): number {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  return dir === "asc" ? a - b : b - a;
}

export function formatDate(iso: string | null | undefined, locale: Locale = "en"): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(intlLocale[locale], {
    day: "numeric",
    month: locale === "hi" ? "long" : "short", // Hindi short months ("नव॰") read poorly
    year: "numeric",
    timeZone: "Asia/Kolkata",
    numberingSystem: "latn",
  });
}

/** Days since an ISO timestamp, floored. */
export function daysSince(iso: string, now = new Date()): number {
  return Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
}

/** Fresh if updated within 7 days (the order asks for weekly stock), ageing up to 14, stale after. */
export function freshness(iso: string | null): { tone: "ok" | "warn" | "bad"; days: number | null } {
  if (!iso) return { tone: "bad", days: null };
  const days = daysSince(iso);
  return { tone: days <= 7 ? "ok" : days <= 14 ? "warn" : "bad", days };
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/** Lowercase and keep only letters/digits (any script), so "Para-mol 650" matches "paramol650". */
export function compact(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

/** Every word of the query must appear somewhere in the text (order-free, punctuation-insensitive). */
export function matchesQuery(text: string, query: string): boolean {
  const hay = compact(text);
  return query
    .split(/\s+/)
    .map(compact)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}
