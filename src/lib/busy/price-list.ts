// Parser for an item list with prices exported from BUSY (or filled into our template).
// Works on a plain matrix of cell values, like the Stock Status parser, so it's unit-tested without Excel files.
//
// BUSY's item list exports vary with the columns chosen, so columns are found by their header text. Required:
// item name, manufacturer (BUSY: "Company"), generic name (BUSY: "Salt"), PTR (purchase price) and PTC (MRP).
// Pack and item group are optional.

import { BusyParseError, toNumber, type Cell } from "./stock-status";

export type ProductCategory = "medicine" | "device" | "nutraceutical";
export type ProductForm = "tablet" | "vial" | "ampoule" | "infusion" | "syringe" | "device" | "jar" | "sachet";

export type PriceListRow = {
  /** Item name exactly as in BUSY; becomes the brand name and is remembered for stock uploads. */
  name: string;
  manufacturer: string;
  generic: string;
  /** Null when the file has no pack column (an existing product's pack is then left as it is). */
  pack: string | null;
  ptrPaise: number;
  ptcPaise: number;
  category: ProductCategory;
  form: ProductForm;
  /** 1-based row number in the sheet, for messages. */
  row: number;
};

export type PriceListField = "name" | "manufacturer" | "generic" | "ptr" | "ptc" | "pack" | "unit" | "group";

export type PriceListReport = {
  items: PriceListRow[];
  /** Rows that can't be imported, with the reason. */
  problems: { row: number; name: string; reason: string }[];
  /** Header text of the column each field was read from. */
  columns: Partial<Record<PriceListField, string>>;
  /** Rows with an item name but none of the details filled in (e.g. a pre-filled template not finished yet). */
  blank: number;
};

const MAX_ROWS = 20_000;
const MAX_PAISE = 1_000_000_000; // ₹1 crore, far above any pack price

// Accepted header names per field, in priority order. Compared after lower-casing and collapsing spaces.
export const PRICE_LIST_HEADERS: Record<PriceListField, string[]> = {
  name: ["item name", "item details", "name of item", "name", "item", "product name", "product", "brand name", "brand", "particulars", "description", "item description"],
  manufacturer: ["manufacturer", "manufacturer name", "company", "company name", "mfr", "mfr.", "mfg", "mfg.", "mfg. by", "mfd. by", "mfd by", "marketed by", "make"],
  generic: ["generic name", "generic", "salt", "salt name", "salt composition", "composition", "content", "contents", "molecule"],
  ptr: ["ptr", "price to retailer", "price to retail", "purchase price", "purc. price", "pur. price", "purchase rate", "purc. rate", "pur. rate", "p. rate", "p.rate", "cost price"],
  // PTC is what the patient pays. An explicit PTC column wins; otherwise MRP, then a sale price.
  ptc: ["ptc", "price to consumer", "mrp", "m.r.p.", "m.r.p", "m r p", "sale price", "sales price", "selling price", "s. rate", "s.rate", "sale rate"],
  pack: ["pack", "packing", "pack size", "packing size", "pack/size", "pkg"],
  unit: ["unit", "units", "main unit"],
  group: ["item group", "group", "category", "item category"],
};

const REQUIRED: { field: PriceListField; label: string }[] = [
  { field: "name", label: "Item name" },
  { field: "manufacturer", label: "Manufacturer (Company)" },
  { field: "generic", label: "Generic name (Salt)" },
  { field: "ptr", label: "PTR (Purchase price)" },
  { field: "ptc", label: "PTC (MRP)" },
];

const norm = (v: Cell): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().toLowerCase().replace(/:$/, "").trim() : "");

const textOf = (v: Cell): string =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim() : typeof v === "number" && Number.isFinite(v) ? String(v) : "";

function findColumn(header: Cell[], names: string[]): number {
  for (const name of names) {
    const idx = header.findIndex((c) => norm(c) === name);
    if (idx !== -1) return idx;
  }
  return -1;
}

/** Dosage form from the item name, for the product illustration. Staff can change it later. */
export function guessForm(name: string): ProductForm {
  const n = ` ${name.toUpperCase().replace(/[^A-Z0-9]+/g, " ")} `;
  const has = (words: string) => new RegExp(` (${words}) `).test(n);
  if (has("SYRINGE|NEEDLE|CANNULA|IV SET|INFUSION SET|SCALP VEIN")) return "syringe";
  // Liquids and topicals before devices, so "OINT ... TUBE" is a jar, not a device.
  if (has("SYP|SYRUP|SUSP|SUSPENSION|DROP|DROPS|GEL|CREAM|OINT|OINTMENT|LOTION|JAR|BOTTLE|SOLUTION|SOLN|LIQUID|MOUTHWASH|SPRAY|SHAMPOO")) return "jar";
  if (has("BELT|KIT|GLOVE|GLOVES|MASK|BANDAGE|GAUZE|CATHETER|TUBE|DRESSING|STRIP|STRIPS|THERMOMETER|NEBULIZER|NEBULISER|DIAPER|DIAPERS|COTTON|URO BAG|URINE BAG|BAG|SUTURE|PAD|PADS|SPLINT|COLLAR|BRACE|CREPE|PLASTER|TAPE")) return "device";
  if (has("AMP|AMPOULE|AMPOULES")) return "ampoule";
  if (has("IV|INFUSION|DNS|RL|NS|DEXTROSE|SALINE")) return "infusion";
  if (has("INJ|INJECTION|INJECTIONS|VIAL|VIALS")) return "vial";
  if (has("SACHET|SACHETS|POWDER|PWD|ORS|GRANULES")) return "sachet";
  return "tablet";
}

/** Category from the BUSY item group when there is one, else from the dosage form. */
export function guessCategory(form: ProductForm, group: string): ProductCategory {
  const g = group.toLowerCase();
  if (/surgical|device|equipment|instrument|consumable|disposable/.test(g)) return "device";
  if (/nutra|supplement|food|protein|health drink|vitamin/.test(g)) return "nutraceutical";
  if (form === "device" || form === "syringe") return "device";
  return "medicine";
}

/** Rupees in a cell → paise, or null if it isn't a usable price. */
function toPaise(v: Cell): number | null {
  const n = toNumber(typeof v === "string" ? v.replace(/₹|rs\.?/gi, "") : v);
  if (n === null || n <= 0) return null;
  const paise = Math.round(n * 100);
  return paise > MAX_PAISE ? null : paise;
}

export function parsePriceList(rows: Cell[][]): PriceListReport {
  if (rows.length > MAX_ROWS) throw new BusyParseError(`The file has more than ${MAX_ROWS.toLocaleString("en-IN")} rows.`);

  // Header row: the first of the first 40 rows with an item-name column and at least one price column.
  let headerRow = -1;
  const cols: Partial<Record<PriceListField, number>> = {};
  for (let r = 0; r < Math.min(rows.length, 40); r++) {
    const row = rows[r] ?? [];
    const name = findColumn(row, PRICE_LIST_HEADERS.name);
    if (name === -1) continue;
    const ptr = findColumn(row, PRICE_LIST_HEADERS.ptr);
    const ptc = findColumn(row, PRICE_LIST_HEADERS.ptc);
    if (ptr === -1 && ptc === -1) continue;
    headerRow = r;
    for (const field of Object.keys(PRICE_LIST_HEADERS) as PriceListField[]) {
      const idx = findColumn(row, PRICE_LIST_HEADERS[field]);
      if (idx !== -1) cols[field] = idx;
    }
    break;
  }
  if (headerRow === -1) {
    const looksLikeStockStatus = rows
      .slice(0, 40)
      .some((row) => row.some((c) => norm(c) === "item details") && row.some((c) => ["cl. qty", "cl.qty", "cl qty"].includes(norm(c))));
    if (looksLikeStockStatus) {
      throw new BusyParseError(
        "This is BUSY's Stock Status report. It has stock quantities but no manufacturer, generic name or prices. Upload it under \"Update stock from BUSY\". For the price list, use BUSY's item list, or download the template pre-filled with your item names and fill in the details.",
      );
    }
    throw new BusyParseError(
      'Couldn\'t find the column headings. The file needs an item name column and price columns ("MRP" and "Purchase Price"). Export the item list from BUSY with those columns, or use the template.',
    );
  }
  const missing = REQUIRED.filter((f) => cols[f.field] === undefined).map((f) => f.label);
  if (missing.length) {
    throw new BusyParseError(`The file has no ${missing.join(", ")} column. Add ${missing.length === 1 ? "it" : "them"} to the BUSY export (or use the template) and upload again.`);
  }

  const header = rows[headerRow]!;
  const columns: PriceListReport["columns"] = {};
  for (const [field, idx] of Object.entries(cols) as [PriceListField, number][]) columns[field] = textOf(header[idx]);

  const items: PriceListRow[] = [];
  const problems: PriceListReport["problems"] = [];
  const seen = new Map<string, number>();
  let blank = 0;
  const at = (row: Cell[], field: PriceListField) => (cols[field] === undefined ? null : row[cols[field]!]);

  for (let r = headerRow + 1; r < rows.length; r++) {
    const row = rows[r] ?? [];
    if (row.some((c) => ["total", "totals", "grand total"].includes(norm(c)))) break;
    const name = textOf(at(row, "name"));
    if (!name) continue;
    const rowNo = r + 1;

    const key = name.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
    const first = seen.get(key);
    if (first !== undefined) {
      problems.push({ row: rowNo, name, reason: `listed twice; row ${first} was used` });
      continue;
    }

    const manufacturer = textOf(at(row, "manufacturer"));
    const generic = textOf(at(row, "generic"));
    const ptrPaise = toPaise(at(row, "ptr"));
    const ptcPaise = toPaise(at(row, "ptc"));
    if (!manufacturer && !generic && textOf(at(row, "ptr")) === "" && textOf(at(row, "ptc")) === "") {
      blank++;
      continue;
    }
    const gaps = [
      !manufacturer && "manufacturer",
      !generic && "generic name",
      ptrPaise === null && "PTR",
      ptcPaise === null && "PTC",
    ].filter(Boolean) as string[];
    if (gaps.length) {
      problems.push({ row: rowNo, name, reason: `no ${gaps.join(", ")}` });
      continue;
    }
    seen.set(key, rowNo);

    const packText = textOf(at(row, "pack"));
    const unitText = textOf(at(row, "unit"));
    const form = guessForm(name);
    items.push({
      name: name.slice(0, 120),
      manufacturer: manufacturer.slice(0, 120),
      generic: generic.slice(0, 200),
      pack: (packText || (cols.pack === undefined && unitText ? `Per ${unitText}` : "") || null)?.slice(0, 60) ?? null,
      ptrPaise: ptrPaise!,
      ptcPaise: ptcPaise!,
      category: guessCategory(form, textOf(at(row, "group"))),
      form,
      row: rowNo,
    });
  }

  if (items.length === 0 && problems.length === 0) {
    throw new BusyParseError(
      blank > 0
        ? `None of the ${blank} items have their details filled in yet. Fill in manufacturer, generic name, PTR and PTC for at least some items, then upload again.`
        : "The file has no item rows below the column headings.",
    );
  }
  return { items, problems, columns, blank };
}

// ---- Plan: what applying the list will change. Pure, shown as the preview and re-run when applying. ----

export type PriceCatalogProduct = {
  id: string;
  brand: string;
  busyName: string | null;
  generic: string;
  manufacturer: string;
  pack: string;
  ptrPaise: number | null;
  ptcPaise: number | null;
};

export type PriceUpdate = {
  productId: string;
  item: PriceListRow;
  /** Human-readable changes, e.g. "PTC ₹58.00 → ₹61.50". */
  changes: string[];
};

export type PricePlan = {
  create: PriceListRow[];
  update: PriceUpdate[];
  unchanged: number;
  /** Items whose PTC is below PTR: allowed, but worth a second look. */
  ptcBelowPtr: PriceListRow[];
};

const key = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
const rupees = (paise: number | null) => paise === null ? "—" : `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function planPriceImport(items: PriceListRow[], products: PriceCatalogProduct[]): PricePlan {
  const byBusyName = new Map<string, PriceCatalogProduct>();
  const byBrand = new Map<string, PriceCatalogProduct>();
  for (const p of products) {
    if (p.busyName && !byBusyName.has(key(p.busyName))) byBusyName.set(key(p.busyName), p);
    if (!byBrand.has(key(p.brand))) byBrand.set(key(p.brand), p);
  }
  const used = new Set<string>();
  const create: PriceListRow[] = [];
  const update: PriceUpdate[] = [];
  let unchanged = 0;

  for (const item of items) {
    const p = byBusyName.get(key(item.name)) ?? byBrand.get(key(item.name));
    if (!p || used.has(p.id)) {
      create.push(item);
      continue;
    }
    used.add(p.id);
    const changes: string[] = [];
    if (p.ptrPaise !== item.ptrPaise) changes.push(`PTR ${rupees(p.ptrPaise)} → ${rupees(item.ptrPaise)}`);
    if (p.ptcPaise !== item.ptcPaise) changes.push(`PTC ${rupees(p.ptcPaise)} → ${rupees(item.ptcPaise)}`);
    if (p.manufacturer !== item.manufacturer) changes.push(`manufacturer → ${item.manufacturer}`);
    if (p.generic !== item.generic) changes.push(`generic → ${item.generic}`);
    if (item.pack !== null && p.pack !== item.pack) changes.push(`pack → ${item.pack}`);
    if (changes.length) update.push({ productId: p.id, item, changes });
    else unchanged++;
  }

  return { create, update, unchanged, ptcBelowPtr: items.filter((i) => i.ptcPaise < i.ptrPaise) };
}
