import type { BusyStockItem } from "./stock-status";

// Decide what a stock import will change. Pure: no database, so it's unit-tested and shown as a preview
// before anything is saved.

/** Comparison key for item names: case, spacing and punctuation don't matter ("Paramol-650 TAB" = "PARAMOL 650 tab"). */
export function nameKey(s: string): string {
  return s
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
}

export type CatalogProduct = { id: string; brand: string; busyName: string | null; inStock: boolean; ptrPaise?: number | null; ptcPaise?: number | null };

/** Choices made on the preview screen: BUSY item name → product id to link it to, or "ignore". */
export type LinkChoices = Record<string, string>;

export type MissingPolicy = "keep" | "out";

export type PlanRow = {
  productId: string;
  brand: string;
  busyName: string;
  closingQty: number;
  before: boolean;
  after: boolean;
  /** Linked on the preview screen (remembered for next time). */
  newLink: boolean;
  /** Prices to set from the file (only when updating prices, the file has a price, and it differs). */
  newPtrPaise: number | null;
  newPtcPaise: number | null;
  oldPtrPaise: number | null;
  oldPtcPaise: number | null;
};

export type StockPlan = {
  matched: PlanRow[];
  /** Items to add as new products (when createNew is on): everything not matched, linked or ignored. */
  create: BusyStockItem[];
  unmatched: BusyStockItem[];
  ignored: BusyStockItem[];
  /** Products in the catalogue that aren't in the file. */
  missing: { productId: string; brand: string; before: boolean; after: boolean }[];
  /** Number of products whose stock status changes. */
  changes: number;
  /** Matched products whose PTR or PTC changes. */
  priceChanges: number;
};

export function planStockImport(
  items: BusyStockItem[],
  products: CatalogProduct[],
  links: LinkChoices = {},
  missingPolicy: MissingPolicy = "keep",
  createNew = false,
  updatePrices = false,
): StockPlan {
  const byBusyName = new Map<string, CatalogProduct>();
  const byBrand = new Map<string, CatalogProduct>();
  for (const p of products) {
    if (p.busyName) byBusyName.set(nameKey(p.busyName), p);
    if (!byBrand.has(nameKey(p.brand))) byBrand.set(nameKey(p.brand), p);
  }
  const productById = new Map(products.map((p) => [p.id, p]));
  const used = new Set<string>();
  const matched: PlanRow[] = [];
  const unmatched: BusyStockItem[] = [];
  const ignored: BusyStockItem[] = [];

  const take = (item: BusyStockItem, p: CatalogProduct, newLink: boolean) => {
    used.add(p.id);
    const ptr = updatePrices && item.ptrPaise != null && item.ptrPaise !== (p.ptrPaise ?? null) ? item.ptrPaise : null;
    const ptc = updatePrices && item.ptcPaise != null && item.ptcPaise !== (p.ptcPaise ?? null) ? item.ptcPaise : null;
    matched.push({
      productId: p.id,
      brand: p.brand,
      busyName: item.name,
      closingQty: item.closingQty,
      before: p.inStock,
      after: item.closingQty > 0,
      newLink,
      newPtrPaise: ptr,
      newPtcPaise: ptc,
      oldPtrPaise: p.ptrPaise ?? null,
      oldPtcPaise: p.ptcPaise ?? null,
    });
  };

  // 1. Automatic: remembered BUSY name, then identical brand name.
  const rest: BusyStockItem[] = [];
  for (const item of items) {
    const key = nameKey(item.name);
    const p = byBusyName.get(key) ?? byBrand.get(key);
    if (p && !used.has(p.id)) take(item, p, false);
    else rest.push(item);
  }
  // 2. Choices from the preview screen.
  for (const item of rest) {
    const choice = links[item.name];
    if (choice === "ignore") {
      ignored.push(item);
      continue;
    }
    const p = choice ? productById.get(choice) : undefined;
    if (p && !used.has(p.id)) take(item, p, true);
    else unmatched.push(item);
  }

  const missing = products
    .filter((p) => !used.has(p.id))
    .map((p) => ({ productId: p.id, brand: p.brand, before: p.inStock, after: missingPolicy === "out" ? false : p.inStock }));

  const changes = matched.filter((m) => m.before !== m.after).length + missing.filter((m) => m.before !== m.after).length;
  const priceChanges = matched.filter((m) => m.newPtrPaise !== null || m.newPtcPaise !== null).length;
  return createNew
    ? { matched, create: unmatched, unmatched: [], ignored, missing, changes, priceChanges }
    : { matched, create: [], unmatched, ignored, missing, changes, priceChanges };
}
