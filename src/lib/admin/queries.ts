import { and, asc, count, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { Uuid } from "./validation";

// Read queries for the admin. Every query is scoped to a pharmacy id the caller has already authorised.

export const PRODUCTS_PAGE_SIZE = 25;

export type ProductFilters = { q?: string; category?: string; stock?: string; details?: string; page?: number };

/** Products created from a stock upload until staff add generic name, manufacturer and prices. */
export const missingDetails = sql`(${schema.products.generic} = '' or ${schema.products.manufacturer} = '' or ${schema.products.ptrPaise} is null or ${schema.products.ptcPaise} is null)`;

export async function listProducts(pharmacyId: string, f: ProductFilters) {
  const db = await getDb();
  const where: SQL[] = [eq(schema.products.pharmacyId, pharmacyId)];
  const q = f.q?.trim();
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    where.push(or(ilike(schema.products.brand, like), ilike(schema.products.generic, like), ilike(schema.products.manufacturer, like))!);
  }
  if (f.category === "medicine" || f.category === "device" || f.category === "nutraceutical") where.push(eq(schema.products.category, f.category));
  if (f.stock === "in") where.push(eq(schema.products.inStock, true));
  if (f.stock === "out") where.push(eq(schema.products.inStock, false));
  if (f.details === "missing") where.push(missingDetails);

  const page = Math.max(1, f.page ?? 1);
  const cond = and(...where);
  const [rows, [total]] = await Promise.all([
    db
      .select()
      .from(schema.products)
      .where(cond)
      .orderBy(asc(schema.products.brand), asc(schema.products.id))
      .limit(PRODUCTS_PAGE_SIZE)
      .offset((page - 1) * PRODUCTS_PAGE_SIZE),
    db.select({ n: count() }).from(schema.products).where(cond),
  ]);
  return { rows, total: total?.n ?? 0, page, pages: Math.max(1, Math.ceil((total?.n ?? 0) / PRODUCTS_PAGE_SIZE)) };
}

export async function getProduct(pharmacyId: string, id: string) {
  if (!Uuid.safeParse(id).success) return null;
  const db = await getDb();
  return (
    (await db.query.products.findFirst({ where: and(eq(schema.products.id, id), eq(schema.products.pharmacyId, pharmacyId)) })) ?? null
  );
}

export async function listPharmacists(pharmacyId: string) {
  const db = await getDb();
  return db.select().from(schema.pharmacists).where(eq(schema.pharmacists.pharmacyId, pharmacyId)).orderBy(asc(schema.pharmacists.createdAt));
}

export async function getPharmacist(pharmacyId: string, id: string) {
  if (!Uuid.safeParse(id).success) return null;
  const db = await getDb();
  return (
    (await db.query.pharmacists.findFirst({
      where: and(eq(schema.pharmacists.id, id), eq(schema.pharmacists.pharmacyId, pharmacyId)),
    })) ?? null
  );
}

export async function dashboardStats(pharmacyId: string) {
  const db = await getDb();
  const [[products], [pharmacists]] = await Promise.all([
    db
      .select({
        total: count(),
        outOfStock: sql<number>`count(*) filter (where ${schema.products.inStock} = false)`.mapWith(Number),
        ptcBelowPtr: sql<number>`count(*) filter (where ${schema.products.ptcPaise} < ${schema.products.ptrPaise})`.mapWith(Number),
        missingDetails: sql<number>`count(*) filter (where ${missingDetails})`.mapWith(Number),
      })
      .from(schema.products)
      .where(eq(schema.products.pharmacyId, pharmacyId)),
    db.select({ total: count() }).from(schema.pharmacists).where(eq(schema.pharmacists.pharmacyId, pharmacyId)),
  ]);
  return {
    products: products?.total ?? 0,
    outOfStock: products?.outOfStock ?? 0,
    ptcBelowPtr: products?.ptcBelowPtr ?? 0,
    missingDetails: products?.missingDetails ?? 0,
    pharmacists: pharmacists?.total ?? 0,
  };
}

export async function recentActivity(pharmacyId: string, limit = 8) {
  const db = await getDb();
  return db
    .select({
      id: schema.auditLog.id,
      action: schema.auditLog.action,
      summary: schema.auditLog.summary,
      createdAt: schema.auditLog.createdAt,
      userName: schema.users.name,
    })
    .from(schema.auditLog)
    .leftJoin(schema.users, eq(schema.users.id, schema.auditLog.userId))
    .where(eq(schema.auditLog.pharmacyId, pharmacyId))
    .orderBy(desc(schema.auditLog.createdAt), desc(schema.auditLog.id))
    .limit(limit);
}

export async function listAllPharmacies() {
  const db = await getDb();
  return db
    .select({ id: schema.pharmacies.id, name: schema.pharmacies.name, slug: schema.pharmacies.slug })
    .from(schema.pharmacies)
    .orderBy(asc(schema.pharmacies.name));
}

export async function listStockImports(pharmacyId: string, limit = 5) {
  const db = await getDb();
  return db
    .select({
      id: schema.stockImports.id,
      kind: schema.stockImports.kind,
      fileName: schema.stockImports.fileName,
      asOf: schema.stockImports.asOf,
      appliedAt: schema.stockImports.appliedAt,
      summary: schema.stockImports.summary,
      createdAt: schema.stockImports.createdAt,
    })
    .from(schema.stockImports)
    .where(eq(schema.stockImports.pharmacyId, pharmacyId))
    .orderBy(desc(schema.stockImports.createdAt))
    .limit(limit);
}

export async function getStockImport(pharmacyId: string, id: string) {
  if (!Uuid.safeParse(id).success) return null;
  const db = await getDb();
  return (
    (await db.query.stockImports.findFirst({
      where: and(eq(schema.stockImports.id, id), eq(schema.stockImports.pharmacyId, pharmacyId)),
    })) ?? null
  );
}

export async function catalogForImport(pharmacyId: string) {
  const db = await getDb();
  return db
    .select({
      id: schema.products.id,
      brand: schema.products.brand,
      pack: schema.products.pack,
      busyName: schema.products.busyName,
      inStock: schema.products.inStock,
      ptrPaise: schema.products.ptrPaise,
      ptcPaise: schema.products.ptcPaise,
    })
    .from(schema.products)
    .where(eq(schema.products.pharmacyId, pharmacyId))
    .orderBy(asc(schema.products.brand));
}

export async function catalogForPriceImport(pharmacyId: string) {
  const db = await getDb();
  return db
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
    .where(eq(schema.products.pharmacyId, pharmacyId));
}
