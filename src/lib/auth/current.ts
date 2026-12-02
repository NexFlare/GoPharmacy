import { asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb, schema } from "@/db";
import type { PharmacyRow, UserRow } from "@/db/schema";
import { SESSION_COOKIE, verifySession } from "./session";

export const ACTIVE_PHARMACY_COOKIE = "gp_pharmacy";

export type CurrentUser = Pick<UserRow, "id" | "email" | "name" | "role" | "pharmacyId">;

/** The signed-in user, re-read from the database on each request so removed users lose access immediately. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const jar = await cookies();
  const claims = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!claims) return null;
  const db = await getDb();
  const user = await db.query.users.findFirst({
    where: eq(schema.users.id, claims.sub),
    columns: { id: true, email: true, name: true, role: true, pharmacyId: true },
  });
  return user ?? null;
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  return user;
}

/**
 * The pharmacy the user is working on.
 * Staff: always their own pharmacy. Admin: the one picked in the switcher (cookie), else the first.
 */
export const getActivePharmacy = cache(async (user: CurrentUser): Promise<PharmacyRow | null> => {
  const db = await getDb();
  if (user.role === "staff") {
    if (!user.pharmacyId) return null;
    return (await db.query.pharmacies.findFirst({ where: eq(schema.pharmacies.id, user.pharmacyId) })) ?? null;
  }
  const chosen = (await cookies()).get(ACTIVE_PHARMACY_COOKIE)?.value;
  if (chosen && /^[0-9a-f-]{36}$/i.test(chosen)) {
    const row = await db.query.pharmacies.findFirst({ where: eq(schema.pharmacies.id, chosen) });
    if (row) return row;
  }
  return (await db.query.pharmacies.findFirst({ orderBy: asc(schema.pharmacies.name) })) ?? null;
});

/** For server actions: the signed-in user and their active pharmacy, or an error to show. */
export async function requireActivePharmacy(): Promise<{ user: CurrentUser; pharmacy: PharmacyRow }> {
  const user = await requireUser();
  const pharmacy = await getActivePharmacy(user);
  if (!pharmacy) throw new Error("No pharmacy is linked to this account.");
  return { user, pharmacy };
}
