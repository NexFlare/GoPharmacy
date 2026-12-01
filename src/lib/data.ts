import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { PharmacistRow, PharmacyRow, ProductRow } from "@/db/schema";
import type { Locale } from "./i18n";
import type { Pharmacist, Pharmacy, Product } from "./types";

// Public read side. Pages depend only on these functions.

export const paiseToRupees = (paise: number) => paise / 100;
export const rupeesToPaise = (rupees: number) => Math.round(rupees * 100);

export function toProduct(r: ProductRow): Product {
  return {
    id: r.id,
    brand: r.brand,
    generic: r.generic,
    manufacturer: r.manufacturer,
    pack: r.pack,
    category: r.category,
    form: r.form,
    imageUrl: r.imageUrl ?? undefined,
    ptr: paiseToRupees(r.ptrPaise),
    ptc: paiseToRupees(r.ptcPaise),
    inStock: r.inStock,
  };
}

export function toPharmacist(r: PharmacistRow): Pharmacist {
  return {
    id: r.id,
    name: r.name,
    registrationNo: r.registrationNo,
    role: r.role ?? undefined,
    roleHi: r.roleHi ?? undefined,
    photoUrl: r.photoUrl ?? undefined,
  };
}

export function toPharmacy(r: PharmacyRow, pharmacists: PharmacistRow[], products: ProductRow[]): Pharmacy {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    hospitalName: r.hospitalName,
    type: r.type,
    district: r.district,
    phone: r.phone ?? undefined,
    hours: r.hours ?? undefined,
    hi: {
      name: r.nameHi ?? undefined,
      hospitalName: r.hospitalNameHi ?? undefined,
      district: r.districtHi ?? undefined,
      hours: r.hoursHi ?? undefined,
      premisesAddress: r.premisesAddressHi ?? undefined,
    },
    license: {
      number: r.licenseNumber,
      holderName: r.licenseHolder,
      premisesAddress: r.premisesAddress,
      validUpto: r.licenseValidUpto ?? undefined,
    },
    pharmacists: pharmacists.map(toPharmacist),
    products: products.map(toProduct),
    pricesUpdatedAt: r.pricesUpdatedAt?.toISOString() ?? null,
    stockUpdatedAt: r.stockUpdatedAt?.toISOString() ?? null,
  };
}

export async function getPharmacy(slug: string): Promise<Pharmacy | null> {
  const db = await getDb();
  const row = await db.query.pharmacies.findFirst({ where: eq(schema.pharmacies.slug, slug) });
  if (!row) return null;
  const [pharmacists, products] = await Promise.all([
    db.select().from(schema.pharmacists).where(eq(schema.pharmacists.pharmacyId, row.id)).orderBy(asc(schema.pharmacists.createdAt)),
    db.select().from(schema.products).where(eq(schema.products.pharmacyId, row.id)).orderBy(asc(schema.products.brand)),
  ]);
  return toPharmacy(row, pharmacists, products);
}

export async function listPharmacies() {
  const db = await getDb();
  const rows = await db.select().from(schema.pharmacies).orderBy(asc(schema.pharmacies.name));
  return rows.map((r) => ({
    slug: r.slug,
    name: r.name,
    hospitalName: r.hospitalName,
    district: r.district,
  }));
}

/** Pharmacy-entered text in the requested language, falling back to English where no Hindi was entered. */
export function localizedText(p: Pick<Pharmacy, "name" | "hospitalName" | "district" | "hours" | "license" | "hi">, locale: Locale) {
  const hi = locale === "hi" ? p.hi : undefined;
  return {
    name: hi?.name || p.name,
    hospitalName: hi?.hospitalName || p.hospitalName,
    district: hi?.district || p.district,
    hours: hi?.hours || p.hours,
    premisesAddress: hi?.premisesAddress || p.license.premisesAddress,
  };
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
