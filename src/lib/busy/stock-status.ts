// Parser for BUSY's "Stock Status" report exported to Excel (Display → Stock Status → Excel).
// Works on a plain matrix of cell values so it can be unit-tested without Excel files.
//
// Layout seen in BUSY exports:
//   title rows ("Stock Status", "From 1-11-2026 to 30-11-2026", "All Items" …)
//   header row: Item Details | Unit | Op.Qty | Avg.Price | Op.Amt. | Purc. | Avg.Price | Amt.In | Sale | Avg.Price | Amt.Out | Cl. Qty | Price | Cl. Amt.
//   one row per item
//   a "Total" row (BUSY puts the word in the Unit column, with the name blank)
// Several columns share a name (three "Avg.Price"), so columns are found by header text and position:
//   stock = "Cl. Qty"; PTR = "Price" (the closing rate); PTC = the "Avg.Price" right after "Sale" (average selling price).
// The pharmacy confirmed this mapping for their BUSY reports. A price of 0 (no sales, or no closing stock) means
// "not known", not "free", so it's stored as null.

export type Cell = string | number | boolean | Date | null | undefined;

export type BusyStockItem = {
  /** Item name exactly as in BUSY. */
  name: string;
  unit: string | null;
  /** Closing quantity. Can be negative in BUSY (services, sales entered before purchases). */
  closingQty: number;
  /** PTR in paise from the "Price" column; null when the report has no such column or the value is 0 / blank. */
  ptrPaise?: number | null;
  /** PTC in paise from the average sale price; null when absent or 0. Optional: older stored uploads lack both. */
  ptcPaise?: number | null;
  /** 1-based row number in the sheet, for messages. */
  row: number;
};

export type BusyStockReport = {
  /** Report period end (yyyy-mm-dd): the date the stock figures are "as on". */
  asOf: string | null;
  periodFrom: string | null;
  items: BusyStockItem[];
  /** Rows that had a name but no usable quantity (e.g. group headings). */
  skipped: { row: number; name: string; reason: string }[];
  /** Same item name appearing on several rows; quantities were added together. */
  merged: string[];
};

export class BusyParseError extends Error {}

const MAX_ROWS = 20_000;

const NAME_HEADERS = ["item details", "item name", "name of item", "particulars", "item"];
// In priority order: specific "closing" headers first, plain "qty" only as a last resort.
const QTY_HEADERS = ["cl. qty", "cl.qty", "cl qty", "cl. qty.", "closing qty", "closing qty.", "closing quantity", "closing stock", "cl. stock", "cl.stock", "qty", "quantity"];
const UNIT_HEADERS = ["unit", "units", "main unit"];
const PTR_HEADERS = ["price", "cl. price", "cl.price", "closing price", "cl. rate", "closing rate"];
const SALE_HEADERS = ["sale", "sales", "sale qty", "sales qty"];
const AVG_PRICE_HEADERS = ["avg.price", "avg. price", "avg price", "average price", "avg.rate", "avg. rate"];
const MAX_PAISE = 1_000_000_000;

/** Rupees → paise; null for blank, zero, negative or absurd values. */
function pricePaise(v: Cell): number | null {
  const n = toNumber(v);
  if (n === null || n <= 0) return null;
  const paise = Math.round(n * 100);
  return paise > MAX_PAISE ? null : paise;
}

const norm = (v: Cell): string =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().toLowerCase() : typeof v === "number" ? String(v) : "";

/** Numbers as BUSY writes them: 12, "12.000", "1,250.50", "(12)" for negatives, "12 Pcs.". */
export function toNumber(v: Cell): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  let s = v.replace(/,/g, "").trim();
  if (!s) return null;
  let negative = false;
  const paren = /^\((.*)\)$/.exec(s);
  if (paren) {
    negative = true;
    s = paren[1]!.trim();
  }
  const m = /^(-?\d+(?:\.\d+)?)/.exec(s);
  if (!m) return null;
  const n = Number(m[1]);
  return negative ? -n : n;
}

function toIsoDate(d: string, mo: string, y: string): string | null {
  const year = y.length === 2 ? 2000 + Number(y) : Number(y);
  const month = Number(mo);
  const day = Number(d);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

const DATE = String.raw`(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})`;

function findPeriod(rows: Cell[][]): { from: string | null; to: string | null } {
  for (const row of rows) {
    for (const cell of row) {
      if (typeof cell !== "string") continue;
      const range = new RegExp(`from\\s+${DATE}\\s+to\\s+${DATE}`, "i").exec(cell);
      if (range) return { from: toIsoDate(range[1]!, range[2]!, range[3]!), to: toIsoDate(range[4]!, range[5]!, range[6]!) };
      const asOn = new RegExp(`as\\s+on\\s+${DATE}`, "i").exec(cell);
      if (asOn) return { from: null, to: toIsoDate(asOn[1]!, asOn[2]!, asOn[3]!) };
    }
  }
  return { from: null, to: null };
}

function findColumn(header: Cell[], names: string[]): number {
  for (const name of names) {
    const idx = header.findIndex((c) => norm(c) === name);
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseStockStatus(rows: Cell[][]): BusyStockReport {
  if (rows.length > MAX_ROWS) throw new BusyParseError(`The file has more than ${MAX_ROWS.toLocaleString("en-IN")} rows.`);

  // Header row: must have an item-name column and a quantity column. Look in the first 40 rows.
  let headerRow = -1;
  let nameCol = -1;
  let qtyCol = -1;
  let unitCol = -1;
  let ptrCol = -1;
  let ptcCol = -1;
  for (let r = 0; r < Math.min(rows.length, 40); r++) {
    const row = rows[r] ?? [];
    const n = findColumn(row, NAME_HEADERS);
    const q = findColumn(row, QTY_HEADERS);
    if (n !== -1 && q !== -1 && n !== q) {
      headerRow = r;
      nameCol = n;
      qtyCol = q;
      unitCol = findColumn(row, UNIT_HEADERS);
      ptrCol = findColumn(row, PTR_HEADERS);
      // PTC: the first average-price column after the "Sale" column.
      const saleCol = findColumn(row, SALE_HEADERS);
      if (saleCol !== -1) ptcCol = row.findIndex((c, i) => i > saleCol && AVG_PRICE_HEADERS.includes(norm(c)));
      break;
    }
  }
  if (headerRow === -1) {
    throw new BusyParseError(
      'This doesn\'t look like a BUSY Stock Status report: couldn\'t find the "Item Details" and "Cl. Qty" columns. Export Display → Stock Status to Excel and upload that file.',
    );
  }

  const period = findPeriod(rows.slice(0, headerRow));
  const byName = new Map<string, BusyStockItem>();
  const merged = new Set<string>();
  const skipped: BusyStockReport["skipped"] = [];

  for (let r = headerRow + 1; r < rows.length; r++) {
    const row = rows[r] ?? [];
    if (row.some((c) => ["total", "grand total"].includes(norm(c)))) break;
    const name = typeof row[nameCol] === "string" ? (row[nameCol] as string).replace(/\s+/g, " ").trim() : typeof row[nameCol] === "number" ? String(row[nameCol]) : "";
    if (!name) continue;
    const qty = toNumber(row[qtyCol]);
    if (qty === null) {
      skipped.push({ row: r + 1, name, reason: "no closing quantity" });
      continue;
    }
    const unitCell = unitCol === -1 ? null : row[unitCol];
    const unit = typeof unitCell === "string" && unitCell.trim() ? unitCell.trim() : null;
    const ptrPaise = ptrCol === -1 ? null : pricePaise(row[ptrCol]);
    const ptcPaise = ptcCol === -1 ? null : pricePaise(row[ptcCol]);
    const key = name.toLowerCase();
    const existing = byName.get(key);
    if (existing) {
      existing.closingQty += qty;
      existing.ptrPaise ??= ptrPaise;
      existing.ptcPaise ??= ptcPaise;
      merged.add(name);
    } else {
      byName.set(key, { name, unit, closingQty: qty, ptrPaise, ptcPaise, row: r + 1 });
    }
  }

  const items = [...byName.values()];
  if (items.length === 0) throw new BusyParseError("The report has no item rows. Check the date range and filters in BUSY and export again.");
  return { asOf: period.to, periodFrom: period.from, items, skipped, merged: [...merged] };
}
