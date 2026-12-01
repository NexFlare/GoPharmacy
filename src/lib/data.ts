import type { Locale } from "./i18n";
import { pharmacies } from "./mock-data";
import type { Pharmacy } from "./types";

// Data access layer. Replace these with database queries later; pages only depend on these functions.

export async function getPharmacy(slug: string): Promise<Pharmacy | null> {
  return pharmacies.find((p) => p.slug === slug) ?? null;
}

export async function listPharmacies(): Promise<Pick<Pharmacy, "slug" | "name" | "hospitalName" | "district" | "hi">[]> {
  return pharmacies.map(({ slug, name, hospitalName, district, hi }) => ({ slug, name, hospitalName, district, hi }));
}

/** Pharmacy-entered text in the requested language, falling back to English where no Hindi was entered. */
export function localizedText(p: Pick<Pharmacy, "name" | "hospitalName" | "district" | "hours" | "license" | "hi">, locale: Locale) {
  const hi = locale === "hi" ? p.hi : undefined;
  return {
    name: hi?.name ?? p.name,
    hospitalName: hi?.hospitalName ?? p.hospitalName,
    district: hi?.district ?? p.district,
    hours: hi?.hours ?? p.hours,
    premisesAddress: hi?.premisesAddress ?? p.license.premisesAddress,
  };
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
