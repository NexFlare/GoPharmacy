"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { logAudit } from "@/lib/audit";
import { requireActivePharmacy } from "@/lib/auth/current";
import { planStockImport, type LinkChoices, type MissingPolicy } from "@/lib/busy/plan";
import { BusyParseError, parseStockStatus, type BusyStockItem } from "@/lib/busy/stock-status";
import { MAX_UPLOAD_BYTES, readFirstSheet } from "@/lib/busy/xlsx";
import { formatDate } from "@/lib/format";
import type { ActionState } from "./action-state";
import { Uuid } from "./validation";

/** Step 1: read the uploaded BUSY report and keep it for the preview. Nothing changes yet. */
export async function uploadStockReport(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, pharmacy } = await requireActivePharmacy();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { message: "Choose the Excel file exported from BUSY." };
  if (file.size > MAX_UPLOAD_BYTES) return { message: "The file is larger than 5 MB." };
  if (!/\.xlsx$/i.test(file.name)) return { message: "Upload an Excel .xlsx file. If BUSY saved .xls, open it in Excel and save as .xlsx." };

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
      where: and(eq(schema.stockImports.id, importId), eq(schema.stockImports.pharmacyId, pharmacy.id)),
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

    const products = await tx
      .select({ id: schema.products.id, brand: schema.products.brand, busyName: schema.products.busyName, inStock: schema.products.inStock })
      .from(schema.products)
      .where(eq(schema.products.pharmacyId, pharmacy.id));
    const plan = planStockImport(items, products, links, missingPolicy);

    const toIn = plan.matched.filter((m) => m.after && !m.before).map((m) => m.productId);
    const toOut = [
      ...plan.matched.filter((m) => !m.after && m.before).map((m) => m.productId),
      ...plan.missing.filter((m) => !m.after && m.before).map((m) => m.productId),
    ];
    const scope = (ids: string[]) => and(eq(schema.products.pharmacyId, pharmacy.id), inArray(schema.products.id, ids));
    if (toIn.length) await tx.update(schema.products).set({ inStock: true }).where(scope(toIn));
    if (toOut.length) await tx.update(schema.products).set({ inStock: false }).where(scope(toOut));
    for (const m of plan.matched.filter((m) => m.newLink)) {
      await tx
        .update(schema.products)
        .set({ busyName: m.busyName })
        .where(and(eq(schema.products.id, m.productId), eq(schema.products.pharmacyId, pharmacy.id)));
    }

    const inStock = plan.matched.filter((m) => m.after).length + plan.missing.filter((m) => m.after).length;
    const outOfStock = products.length - inStock;
    const asOf = imp.asOf ? ` (stock as on ${formatDate(imp.asOf)})` : "";
    const summary = `Updated stock from BUSY${asOf}: ${plan.changes} changed, ${inStock} in stock, ${outOfStock} out of stock`;

    await tx.update(schema.pharmacies).set({ stockUpdatedAt: new Date() }).where(eq(schema.pharmacies.id, pharmacy.id));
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
      details: { importId, fileName: imp.fileName, matched: plan.matched.length, unmatched: plan.unmatched.length, newLinks: plan.matched.filter((m) => m.newLink).length },
    });
    return { ok: true } as const;
  });

  if ("error" in result) return { message: result.error };
  revalidatePath("/admin", "layout");
  redirect(`/admin/import/${importId}`);
}
