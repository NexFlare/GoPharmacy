"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ZodError } from "zod";
import { getDb, schema } from "@/db";
import { logAudit } from "@/lib/audit";
import { ACTIVE_PHARMACY_COOKIE, requireActivePharmacy, requireUser } from "@/lib/auth/current";
import { generatePassword, hashPassword } from "@/lib/auth/password";
import { formatINR } from "@/lib/format";
import type { ActionState } from "./action-state";
import { fieldErrors, NewPharmacyInput, PharmacistInput, ProductInput, ProfileInput, Uuid } from "./validation";
import { deleteStoredPhoto, savePharmacistPhoto } from "@/lib/storage";

// Every action re-checks the signed-in user and scopes writes to their active pharmacy.

const rupees = (paise: number | null) => (paise === null ? "—" : formatINR(paise / 100));

function refresh() {
  revalidatePath("/admin", "layout");
}

/** Validation failed: field messages plus what was typed, so the form can be refilled (React resets forms after an action). */
function invalid(error: ZodError, formData: FormData): ActionState {
  return { message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(error), values: formValues(formData) };
}

function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [k, v] of formData) if (typeof v === "string" && !k.startsWith("$ACTION")) values[k] = v;
  return values;
}

function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

/* ───────────── Products ───────────── */

export async function createProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, pharmacy } = await requireActivePharmacy();
  const parsed = ProductInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const v = parsed.data;

  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx.insert(schema.products).values({ ...v, pharmacyId: pharmacy.id });
    const now = new Date();
    await tx.update(schema.pharmacies).set({ pricesUpdatedAt: now, stockUpdatedAt: now }).where(eq(schema.pharmacies.id, pharmacy.id));
    await logAudit(tx, {
      pharmacyId: pharmacy.id,
      userId: user.id,
      action: "product.create",
      summary: `Added ${v.brand} (PTR ${rupees(v.ptrPaise)}, PTC ${rupees(v.ptcPaise)})`,
    });
  });
  refresh();
  redirect("/admin/products?notice=created");
}

export async function updateProduct(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, pharmacy } = await requireActivePharmacy();
  if (!Uuid.safeParse(id).success) return { message: "Product not found." };
  const parsed = ProductInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const v = parsed.data;

  const db = await getDb();
  const result = await db.transaction(async (tx) => {
    const scope = and(eq(schema.products.id, id), eq(schema.products.pharmacyId, pharmacy.id));
    const before = await tx.query.products.findFirst({ where: scope });
    if (!before) return "missing" as const;
    await tx.update(schema.products).set(v).where(scope);

    const priceChanged = before.ptrPaise !== v.ptrPaise || before.ptcPaise !== v.ptcPaise;
    const stockChanged = before.inStock !== v.inStock;
    const now = new Date();
    if (priceChanged || stockChanged) {
      await tx
        .update(schema.pharmacies)
        .set({ ...(priceChanged && { pricesUpdatedAt: now }), ...(stockChanged && { stockUpdatedAt: now }) })
        .where(eq(schema.pharmacies.id, pharmacy.id));
    }
    const changes: string[] = [];
    if (before.ptrPaise !== v.ptrPaise) changes.push(`PTR ${rupees(before.ptrPaise)} → ${rupees(v.ptrPaise)}`);
    if (before.ptcPaise !== v.ptcPaise) changes.push(`PTC ${rupees(before.ptcPaise)} → ${rupees(v.ptcPaise)}`);
    if (stockChanged) changes.push(v.inStock ? "now in stock" : "now out of stock");
    await logAudit(tx, {
      pharmacyId: pharmacy.id,
      userId: user.id,
      action: "product.update",
      summary: `Updated ${v.brand}${changes.length ? `: ${changes.join(", ")}` : ""}`,
    });
    return "ok" as const;
  });
  if (result === "missing") return { message: "Product not found. It may have been deleted." };
  refresh();
  redirect("/admin/products?notice=updated");
}

export async function deleteProduct(id: string) {
  const { user, pharmacy } = await requireActivePharmacy();
  if (!Uuid.safeParse(id).success) redirect("/admin/products");
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [deleted] = await tx
      .delete(schema.products)
      .where(and(eq(schema.products.id, id), eq(schema.products.pharmacyId, pharmacy.id)))
      .returning({ brand: schema.products.brand });
    if (!deleted) return;
    const now = new Date();
    await tx.update(schema.pharmacies).set({ pricesUpdatedAt: now, stockUpdatedAt: now }).where(eq(schema.pharmacies.id, pharmacy.id));
    await logAudit(tx, { pharmacyId: pharmacy.id, userId: user.id, action: "product.delete", summary: `Removed ${deleted.brand}` });
  });
  refresh();
  redirect("/admin/products?notice=deleted");
}

export async function toggleStock(id: string) {
  const { user, pharmacy } = await requireActivePharmacy();
  if (!Uuid.safeParse(id).success) return;
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [row] = await tx
      .update(schema.products)
      .set({ inStock: sql`not ${schema.products.inStock}` })
      .where(and(eq(schema.products.id, id), eq(schema.products.pharmacyId, pharmacy.id)))
      .returning({ brand: schema.products.brand, inStock: schema.products.inStock });
    if (!row) return;
    await tx.update(schema.pharmacies).set({ stockUpdatedAt: new Date() }).where(eq(schema.pharmacies.id, pharmacy.id));
    await logAudit(tx, {
      pharmacyId: pharmacy.id,
      userId: user.id,
      action: "product.stock",
      summary: `Marked ${row.brand} ${row.inStock ? "in stock" : "out of stock"}`,
    });
  });
  refresh();
}

/* ───────────── Pharmacists ───────────── */

/** The photo chosen on the form, if any: a non-empty file in the "photo" field. */
function chosenPhoto(formData: FormData): File | null {
  const f = formData.get("photo");
  return f instanceof File && f.size > 0 ? f : null;
}

export async function createPharmacist(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, pharmacy } = await requireActivePharmacy();
  const parsed = PharmacistInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  let photoUrl: string | null = null;
  const photo = chosenPhoto(formData);
  if (photo) {
    const saved = await savePharmacistPhoto(pharmacy.id, photo);
    if ("error" in saved) return { message: saved.error, fieldErrors: { photo: saved.error }, values: formValues(formData) };
    photoUrl = saved.url;
  }
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx.insert(schema.pharmacists).values({ ...parsed.data, photoUrl, pharmacyId: pharmacy.id });
    await logAudit(tx, {
      pharmacyId: pharmacy.id,
      userId: user.id,
      action: "pharmacist.create",
      summary: `Added pharmacist ${parsed.data.name}${photoUrl ? " with photo" : ""}`,
    });
  });
  refresh();
  redirect("/admin/pharmacists?notice=created");
}

export async function updatePharmacist(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, pharmacy } = await requireActivePharmacy();
  if (!Uuid.safeParse(id).success) return { message: "Pharmacist not found." };
  const parsed = PharmacistInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const db = await getDb();
  const existing = await db.query.pharmacists.findFirst({
    where: and(eq(schema.pharmacists.id, id), eq(schema.pharmacists.pharmacyId, pharmacy.id)),
    columns: { photoUrl: true },
  });
  if (!existing) return { message: "Pharmacist not found. They may have been removed." };

  // Photo: a new file replaces the old one; "remove" clears it; otherwise it stays as it is.
  let photoUrl = existing.photoUrl;
  const photo = chosenPhoto(formData);
  if (photo) {
    const saved = await savePharmacistPhoto(pharmacy.id, photo);
    if ("error" in saved) return { message: saved.error, fieldErrors: { photo: saved.error }, values: formValues(formData) };
    photoUrl = saved.url;
  } else if (formData.get("removePhoto") === "on") {
    photoUrl = null;
  }

  const updated = await db.transaction(async (tx) => {
    const rows = await tx
      .update(schema.pharmacists)
      .set({ ...parsed.data, photoUrl })
      .where(and(eq(schema.pharmacists.id, id), eq(schema.pharmacists.pharmacyId, pharmacy.id)))
      .returning({ id: schema.pharmacists.id });
    if (!rows.length) return false;
    const photoNote = photoUrl === existing.photoUrl ? "" : photoUrl ? " (new photo)" : " (photo removed)";
    await logAudit(tx, { pharmacyId: pharmacy.id, userId: user.id, action: "pharmacist.update", summary: `Updated pharmacist ${parsed.data.name}${photoNote}` });
    return true;
  });
  if (!updated) {
    if (photoUrl !== existing.photoUrl) await deleteStoredPhoto(photoUrl);
    return { message: "Pharmacist not found. They may have been removed." };
  }
  if (photoUrl !== existing.photoUrl) await deleteStoredPhoto(existing.photoUrl);
  refresh();
  redirect("/admin/pharmacists?notice=updated");
}

export async function deletePharmacist(id: string) {
  const { user, pharmacy } = await requireActivePharmacy();
  if (!Uuid.safeParse(id).success) redirect("/admin/pharmacists");
  const db = await getDb();
  const removed = await db.transaction(async (tx) => {
    const [row] = await tx
      .delete(schema.pharmacists)
      .where(and(eq(schema.pharmacists.id, id), eq(schema.pharmacists.pharmacyId, pharmacy.id)))
      .returning({ name: schema.pharmacists.name, photoUrl: schema.pharmacists.photoUrl });
    if (row) await logAudit(tx, { pharmacyId: pharmacy.id, userId: user.id, action: "pharmacist.delete", summary: `Removed pharmacist ${row.name}` });
    return row;
  });
  await deleteStoredPhoto(removed?.photoUrl);
  refresh();
  redirect("/admin/pharmacists?notice=deleted");
}

/* ───────────── Pharmacy ───────────── */

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, pharmacy } = await requireActivePharmacy();
  const parsed = ProfileInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx.update(schema.pharmacies).set(parsed.data).where(eq(schema.pharmacies.id, pharmacy.id));
    await logAudit(tx, { pharmacyId: pharmacy.id, userId: user.id, action: "pharmacy.update", summary: "Updated pharmacy and license details" });
  });
  refresh();
  return { ok: true, message: "Pharmacy details saved. The public page is updated." };
}

/** Weekly confirmation that the list is still correct, even if nothing changed. */
export async function confirmCurrent(what: "stock" | "prices") {
  const { user, pharmacy } = await requireActivePharmacy();
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx
      .update(schema.pharmacies)
      .set(what === "stock" ? { stockUpdatedAt: new Date() } : { pricesUpdatedAt: new Date() })
      .where(eq(schema.pharmacies.id, pharmacy.id));
    await logAudit(tx, {
      pharmacyId: pharmacy.id,
      userId: user.id,
      action: `${what}.confirm`,
      summary: what === "stock" ? "Confirmed stock list is current" : "Confirmed price list is current",
    });
  });
  refresh();
}

/** Admin only: choose which pharmacy to work on. */
export async function setActivePharmacy(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("pharmacyId") ?? "");
  if (user.role !== "admin" || !Uuid.safeParse(id).success) return;
  const db = await getDb();
  const exists = await db.query.pharmacies.findFirst({ where: eq(schema.pharmacies.id, id), columns: { id: true } });
  if (!exists) return;
  (await cookies()).set(ACTIVE_PHARMACY_COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/admin");
}

/** Admin only: onboard a pharmacy, optionally with a staff login. */
export async function createPharmacy(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (user.role !== "admin") return { message: "Only platform admins can add pharmacies." };
  const parsed = NewPharmacyInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const { staffEmail, staffName, ...p } = parsed.data;

  const db = await getDb();
  const password = staffEmail ? generatePassword() : null;
  const passwordHash = password ? await hashPassword(password) : null;
  let pharmacyId: string;
  try {
    pharmacyId = await db.transaction(async (tx) => {
      const [row] = await tx.insert(schema.pharmacies).values(p).returning({ id: schema.pharmacies.id });
      const id = row!.id;
      if (staffEmail && staffName && passwordHash) {
        await tx.insert(schema.users).values({ email: staffEmail, name: staffName, role: "staff", pharmacyId: id, passwordHash });
      }
      await logAudit(tx, { pharmacyId: id, userId: user.id, action: "pharmacy.create", summary: `Created pharmacy ${p.name}` });
      return id;
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      const msg = String((err as Error).message ?? "") + String((err as { cause?: Error }).cause?.message ?? "");
      return msg.includes("users")
        ? { message: "That staff email already has a login.", fieldErrors: { staffEmail: "This email already has a login" }, values: formValues(formData) }
        : { message: "That web address is taken.", fieldErrors: { slug: "Choose a different web address" }, values: formValues(formData) };
    }
    throw err;
  }

  (await cookies()).set(ACTIVE_PHARMACY_COOKIE, pharmacyId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: 60 * 60 * 24 * 30,
  });
  refresh();
  return {
    ok: true,
    message: `${p.name} created. Add its pharmacists and products next.`,
    credentials: staffEmail && password ? { email: staffEmail, password } : undefined,
  };
}
