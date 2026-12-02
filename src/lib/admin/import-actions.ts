"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { logAudit } from "@/lib/audit";
import { requireActivePharmacy } from "@/lib/auth/current";
import { planStockImport, type LinkChoices, type MissingPolicy } from "@/lib/busy/plan";
import { guessCategory, guessForm, parsePriceList, planPriceImport, type PriceListRow } from "@/lib/busy/price-list";
import { BusyParseError, parseStockStatus, type BusyStockItem } from "@/lib/busy/stock-status";
import { MAX_UPLOAD_BYTES, readFirstSheet } from "@/lib/busy/xlsx";
import { formatDate } from "@/lib/format";
import type { ActionState } from "./action-state";
import { Uuid } from "./validation";

/** The uploaded .xlsx from a form, or a message saying what's wrong with it. */
function uploadedFile(formData: FormData): File | string {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return "Choose the Excel file exported from BUSY.";
  if (file.size > MAX_UPLOAD_BYTES) return "The file is larger than 5 MB.";
  if (!/\.xlsx$/i.test(file.name)) return "Upload an Excel .xlsx file. If BUSY saved .xls, open it in Excel and save as .xlsx.";
  return file;
}

/** Step 1: read the uploaded BUSY report and keep it for the preview. Nothing changes yet. */
export async function uploadStockReport(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, pharmacy } = await requireActivePharmacy();
  const file = uploadedFile(formData);
  if (typeof file === "string") return { message: file };

  let report;
  try {
    report = parseStockStatus(await readFirstSheet(await file.arrayBuffer()));
  } catch (err) {
    if (err instanceof BusyParseError) return { message: err.message };
    throw err;
  }

  const db = await getDb();
  const [row] = await db
    .insert(schema.stockImports)
    .values({
      pharmacyId: pharmacy.id,
      userId: user.id,
      fileName: file.name.slice(0, 200),
      asOf: report.asOf,
      periodFrom: report.periodFrom,
      items: report.items,
      skipped: report.skipped,
    })
    .returning({ id: schema.stockImports.id });
  redirect(`/admin/import/${row!.id}`);
}

/** Step 2: apply a previewed import. Re-plans against current data so a stale preview can't do harm. */
export async function applyStockImport(importId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, pharmacy } = await requireActivePharmacy();
  if (!Uuid.safeParse(importId).success) return { message: "Import not found." };
  const db = await getDb();

  const result = await db.transaction(async (tx) => {
    const imp = await tx.query.stockImports.findFirst({
      where: and(eq(schema.stockImports.id, importId), eq(schema.stockImports.pharmacyId, pharmacy.id), eq(schema.stockImports.kind, "stock")),
    });
    if (!imp) return { error: "Import not found." } as const;
    if (imp.appliedAt) return { error: "This file has already been applied. Upload a new export to update stock again." } as const;

    const items = imp.items as BusyStockItem[];
    const links: LinkChoices = {};
    items.forEach((item, i) => {
      const v = formData.get(`link:${i}`);
      if (typeof v === "string" && v) links[item.name] = v;
    });
    const missingPolicy: MissingPolicy = formData.get("missing") === "out" ? "out" : "keep";
    const createNew = formData.get("create") === "on";
    const updatePrices = formData.get("prices") === "on";

    const products = await tx
      .select({
        id: schema.products.id,
        brand: schema.products.brand,
        busyName: schema.products.busyName,
        inStock: schema.products.inStock,
        ptrPaise: schema.products.ptrPaise,
        ptcPaise: schema.products.ptcPaise,
      })
      .from(schema.products)
      .where(eq(schema.products.pharmacyId, pharmacy.id));
    const plan = planStockImport(items, products, links, missingPolicy, createNew, updatePrices);

    // Items not on the price list become products with their stock, and with PTR / PTC from the report when prices are
    // being updated (a price of 0 in BUSY is left empty). Generic name and manufacturer aren't in the report: they stay
    // empty ("—" on the public page) until staff add them. The BUSY name is remembered for matching.
    for (let i = 0; i < plan.create.length; i += 500) {
      await tx.insert(schema.products).values(
        plan.create.slice(i, i + 500).map((item) => {
          const form = guessForm(item.name);
          return {
            pharmacyId: pharmacy.id,
            brand: item.name.slice(0, 120),
            busyName: item.name,
            generic: "",
            manufacturer: "",
            pack: "",
            category: guessCategory(form, ""),
            form,
            ptrPaise: updatePrices ? (item.ptrPaise ?? null) : null,
            ptcPaise: updatePrices ? (item.ptcPaise ?? null) : null,
            inStock: item.closingQty > 0,
          };
        }),
      );
    }

    const toIn = plan.matched.filter((m) => m.after && !m.before).map((m) => m.productId);
    const toOut = [
      ...plan.matched.filter((m) => !m.after && m.before).map((m) => m.productId),
      ...plan.missing.filter((m) => !m.after && m.before).map((m) => m.productId),
    ];
    const scope = (ids: string[]) => and(eq(schema.products.pharmacyId, pharmacy.id), inArray(schema.products.id, ids));
    if (toIn.length) await tx.update(schema.products).set({ inStock: true }).where(scope(toIn));
    if (toOut.length) await tx.update(schema.products).set({ inStock: false }).where(scope(toOut));
    for (const m of plan.matched.filter((m) => m.newPtrPaise !== null || m.newPtcPaise !== null)) {
      await tx
        .update(schema.products)
        .set({ ...(m.newPtrPaise !== null ? { ptrPaise: m.newPtrPaise } : {}), ...(m.newPtcPaise !== null ? { ptcPaise: m.newPtcPaise } : {}) })
        .where(and(eq(schema.products.id, m.productId), eq(schema.products.pharmacyId, pharmacy.id)));
    }
    for (const m of plan.matched.filter((m) => m.newLink)) {
      await tx
        .update(schema.products)
        .set({ busyName: m.busyName })
        .where(and(eq(schema.products.id, m.productId), eq(schema.products.pharmacyId, pharmacy.id)));
    }

    const created = plan.create.length;
    const inStock = plan.matched.filter((m) => m.after).length + plan.missing.filter((m) => m.after).length + plan.create.filter((c) => c.closingQty > 0).length;
    const outOfStock = products.length + created - inStock;
    const asOf = imp.asOf ? ` (stock as on ${formatDate(imp.asOf)})` : "";
    const createdWithPrice = updatePrices ? plan.create.filter((c) => c.ptrPaise != null || c.ptcPaise != null).length : 0;
    const pricesSet = plan.priceChanges + createdWithPrice;
    const summary = `Updated stock from BUSY${asOf}: ${created ? `${created} new products added, ` : ""}${plan.changes} changed, ${inStock} in stock, ${outOfStock} out of stock${pricesSet ? `, prices updated for ${pricesSet}` : ""}`;

    await tx
      .update(schema.pharmacies)
      .set({ stockUpdatedAt: new Date(), ...(pricesSet ? { pricesUpdatedAt: new Date() } : {}) })
      .where(eq(schema.pharmacies.id, pharmacy.id));
    const applied = await tx
      .update(schema.stockImports)
      .set({ appliedAt: new Date(), summary })
      .where(and(eq(schema.stockImports.id, importId), isNull(schema.stockImports.appliedAt)))
      .returning({ id: schema.stockImports.id });
    if (!applied.length) throw new Error("Import was applied concurrently");
    await logAudit(tx, {
      pharmacyId: pharmacy.id,
      userId: user.id,
      action: "stock.import",
      summary,
      details: {
        importId,
        fileName: imp.fileName,
        matched: plan.matched.length,
        created,
        pricesSet,
        unmatched: plan.unmatched.length,
        newLinks: plan.matched.filter((m) => m.newLink).length,
      },
    });
    return { ok: true } as const;
  });

  if ("error" in result) return { message: result.error };
  revalidatePath("/admin", "layout");
  redirect(`/admin/import/${importId}`);
}

/** Price list step 1: read the uploaded item list and keep it for the preview. Nothing changes yet. */
export async function uploadPriceList(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, pharmacy } = await requireActivePharmacy();
  const file = uploadedFile(formData);
  if (typeof file === "string") return { message: file };

  let report;
  try {
    report = parsePriceList(await readFirstSheet(await file.arrayBuffer()));
  } catch (err) {
    if (err instanceof BusyParseError) return { message: err.message };
    throw err;
  }

  const db = await getDb();
  const [row] = await db
    .insert(schema.stockImports)
    .values({
      pharmacyId: pharmacy.id,
      userId: user.id,
      kind: "prices",
      fileName: file.name.slice(0, 200),
      items: report.items,
      skipped: report.problems,
      meta: { columns: report.columns, blank: report.blank },
    })
    .returning({ id: schema.stockImports.id });
  redirect(`/admin/import/${row!.id}`);
}

/** Price list step 2: add new products and update prices and details of existing ones. Re-plans against current data. */
export async function applyPriceList(importId: string): Promise<ActionState> {
  const { user, pharmacy } = await requireActivePharmacy();
  if (!Uuid.safeParse(importId).success) return { message: "Import not found." };
  const db = await getDb();

  const result = await db.transaction(async (tx) => {
    const imp = await tx.query.stockImports.findFirst({
      where: and(eq(schema.stockImports.id, importId), eq(schema.stockImports.pharmacyId, pharmacy.id), eq(schema.stockImports.kind, "prices")),
    });
    if (!imp) return { error: "Import not found." } as const;
    if (imp.appliedAt) return { error: "This file has already been applied. Upload it again to apply new changes." } as const;

    const products = await tx
      .select({
        id: schema.products.id,
        brand: schema.products.brand,
        busyName: schema.products.busyName,
        generic: schema.products.generic,
        manufacturer: schema.products.manufacturer,
        pack: schema.products.pack,
        ptrPaise: schema.products.ptrPaise,
        ptcPaise: schema.products.ptcPaise,
      })
      .from(schema.products)
      .where(eq(schema.products.pharmacyId, pharmacy.id));
    const plan = planPriceImport(imp.items as PriceListRow[], products);

    // New products start out of stock; the weekly Stock Status upload sets stock.
    for (let i = 0; i < plan.create.length; i += 500) {
      await tx.insert(schema.products).values(
        plan.create.slice(i, i + 500).map((item) => ({
          pharmacyId: pharmacy.id,
          brand: item.name,
          busyName: item.name,
          generic: item.generic,
          manufacturer: item.manufacturer,
          pack: item.pack ?? "Per unit",
          category: item.category,
          form: item.form,
          ptrPaise: item.ptrPaise,
          ptcPaise: item.ptcPaise,
          inStock: false,
        })),
      );
    }
    for (const u of plan.update) {
      await tx
        .update(schema.products)
        .set({
          generic: u.item.generic,
          manufacturer: u.item.manufacturer,
          ptrPaise: u.item.ptrPaise,
          ptcPaise: u.item.ptcPaise,
          busyName: u.item.name,
          ...(u.item.pack !== null ? { pack: u.item.pack } : {}),
        })
        .where(and(eq(schema.products.id, u.productId), eq(schema.products.pharmacyId, pharmacy.id)));
    }

    const summary = `Price list from BUSY: ${plan.create.length} added, ${plan.update.length} updated, ${plan.unchanged} unchanged`;
    if (plan.create.length || plan.update.length) {
      await tx.update(schema.pharmacies).set({ pricesUpdatedAt: new Date() }).where(eq(schema.pharmacies.id, pharmacy.id));
    }
    const applied = await tx
      .update(schema.stockImports)
      .set({ appliedAt: new Date(), summary })
      .where(and(eq(schema.stockImports.id, importId), isNull(schema.stockImports.appliedAt)))
      .returning({ id: schema.stockImports.id });
    if (!applied.length) throw new Error("Import was applied concurrently");
    await logAudit(tx, {
      pharmacyId: pharmacy.id,
      userId: user.id,
      action: "prices.import",
      summary,
      details: { importId, fileName: imp.fileName, added: plan.create.length, updated: plan.update.length, unchanged: plan.unchanged },
    });
    return { ok: true } as const;
  });

  if ("error" in result) return { message: result.error };
  revalidatePath("/admin", "layout");
  revalidatePath(`/p/${pharmacy.slug}`);
  revalidatePath(`/hi/p/${pharmacy.slug}`);
  redirect(`/admin/import/${importId}`);
}
