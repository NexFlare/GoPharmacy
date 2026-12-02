import { sql } from "drizzle-orm";
import { bigint, boolean, date, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const pharmacies = pgTable("pharmacies", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  type: text("type", { enum: ["hospital_inpatient", "retail"] }).notNull().default("hospital_inpatient"),
  name: text("name").notNull(),
  hospitalName: text("hospital_name").notNull(),
  district: text("district").notNull(),
  phone: text("phone"),
  hours: text("hours"),
  // Hindi versions of pharmacy-entered text; any missing field falls back to English on the public page.
  nameHi: text("name_hi"),
  hospitalNameHi: text("hospital_name_hi"),
  districtHi: text("district_hi"),
  hoursHi: text("hours_hi"),
  premisesAddressHi: text("premises_address_hi"),
  // License details required by the order.
  licenseNumber: text("license_number").notNull(),
  licenseHolder: text("license_holder").notNull(),
  premisesAddress: text("premises_address").notNull(),
  licenseValidUpto: date("license_valid_upto", { mode: "string" }),
  // Set when prices / stock change, or when staff confirm the weekly review.
  pricesUpdatedAt: timestamp("prices_updated_at", { withTimezone: true }),
  stockUpdatedAt: timestamp("stock_updated_at", { withTimezone: true }),
  ...timestamps,
});

export const pharmacists = pgTable(
  "pharmacists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pharmacyId: uuid("pharmacy_id")
      .notNull()
      .references(() => pharmacies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    registrationNo: text("registration_no").notNull(),
    role: text("role"),
    roleHi: text("role_hi"),
    photoUrl: text("photo_url"),
    ...timestamps,
  },
  (t) => [index("pharmacists_pharmacy_idx").on(t.pharmacyId)],
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pharmacyId: uuid("pharmacy_id")
      .notNull()
      .references(() => pharmacies.id, { onDelete: "cascade" }),
    brand: text("brand").notNull(),
    generic: text("generic").notNull(),
    manufacturer: text("manufacturer").notNull(),
    pack: text("pack").notNull(),
    category: text("category", { enum: ["medicine", "device", "nutraceutical"] }).notNull(),
    form: text("form", { enum: ["tablet", "vial", "ampoule", "infusion", "syringe", "device", "jar", "sachet"] }).notNull(),
    imageUrl: text("image_url"),
    // Money in paise (integer) to avoid floating-point rounding. Null until entered: products created from a BUSY
    // Stock Status upload have no prices (nor generic name / manufacturer, stored as "") until staff add them.
    ptrPaise: integer("ptr_paise"),
    ptcPaise: integer("ptc_paise"),
    inStock: boolean("in_stock").notNull().default(true),
    // Item name in BUSY, remembered when linked during a stock import so later imports match automatically.
    busyName: text("busy_name"),
    ...timestamps,
  },
  (t) => [index("products_pharmacy_idx").on(t.pharmacyId)],
);

/** An uploaded BUSY file (Stock Status report, or item list with prices): kept for the preview, then marked applied. */
export const stockImports = pgTable(
  "stock_imports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** "stock": Stock Status report (items: BusyStockItem[]). "prices": item list with prices (items: PriceListRow[]). */
    kind: text("kind", { enum: ["stock", "prices"] }).notNull().default("stock"),
    pharmacyId: uuid("pharmacy_id")
      .notNull()
      .references(() => pharmacies.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    fileName: text("file_name").notNull(),
    asOf: date("as_of", { mode: "string" }),
    periodFrom: date("period_from", { mode: "string" }),
    /** Parsed rows: { name, unit, closingQty, row }[] */
    items: jsonb("items").notNull(),
    skipped: jsonb("skipped").notNull(),
    /** Price lists: which file column each field was read from, e.g. { ptc: "MRP" }. */
    meta: jsonb("meta"),
    appliedAt: timestamp("applied_at", { withTimezone: true }),
    summary: text("summary"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("stock_imports_pharmacy_created_idx").on(t.pharmacyId, t.createdAt)],
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    // admin: platform operator, all pharmacies. staff: one pharmacy only.
    role: text("role", { enum: ["admin", "staff"] }).notNull().default("staff"),
    pharmacyId: uuid("pharmacy_id").references(() => pharmacies.id, { onDelete: "set null" }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex("users_email_idx").on(sql`lower(${t.email})`)],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    pharmacyId: uuid("pharmacy_id").references(() => pharmacies.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    summary: text("summary").notNull(),
    details: jsonb("details"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_pharmacy_created_idx").on(t.pharmacyId, t.createdAt)],
);

export type PharmacyRow = typeof pharmacies.$inferSelect;
export type PharmacistRow = typeof pharmacists.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type UserRow = typeof users.$inferSelect;
