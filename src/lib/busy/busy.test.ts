import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { nameKey, planStockImport, type CatalogProduct } from "./plan";
import { BusyParseError, parseStockStatus, toNumber, type Cell } from "./stock-status";
import { readFirstSheet } from "./xlsx";

// Same layout as a BUSY "Stock Status" export (fictional items).
const HEADER = ["Item Details", "Unit", "Op.Qty", "Avg.Price", "Op.Amt.", "Purc.", "Avg.Price", "Amt.In", "Sale", "Avg.Price", "Amt.Out", "Cl. Qty", "Price", "Cl. Amt."];
const sample = (): Cell[][] => [
  [],
  [],
  [],
  ["Stock Status"],
  ["From 1-11-2026 to 30-11-2026"],
  ["All Items", null, null, null, null, null, null, "All MC"],
  [],
  HEADER,
  ["PARAMOL 650 TAB", "Strip", 40, 14, 560, 10, 14, 140, 15, 33.5, 502.5, 35, 14, 490],
  ["CEFRIX 1GM INJ", "Vial", 5, 28.5, 142.5, 0, 0, 0, 5, 64, 320, 0, 0, 0],
  ["Dressing charges", "NOS.", -12, 50, -600, 0, 0, 0, 3, 50, 150, -15, 50, -750],
  ["ANTIBIOTICS", null, null, null, null, null, null, null, null, null, null, null, null, null],
  ["ORS SACHET", "Pcs.", 10, 6, 60, 0, 0, 0, 0, 0, 0, "10.000", 6, 60],
  [],
  [null, "Total", 43, null, 162.5, 10, null, 140, 23, null, 972.5, 30, null, -200],
  ["AFTER TOTAL", "Pcs.", 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1],
];

describe("toNumber", () => {
  it.each([
    [12, 12],
    ["12.000", 12],
    ["1,250.50", 1250.5],
    ["(12)", -12],
    ["-3", -3],
    ["12 Pcs.", 12],
    ["", null],
    ["abc", null],
    [null, null],
  ] as [Cell, number | null][])("%s → %s", (input, out) => {
    expect(toNumber(input)).toBe(out);
  });
});

describe("parseStockStatus", () => {
  it("reads items, closing quantity, unit and the period", () => {
    const r = parseStockStatus(sample());
    expect(r.asOf).toBe("2026-11-30");
    expect(r.periodFrom).toBe("2026-11-01");
    expect(r.items.map((i) => [i.name, i.closingQty, i.unit])).toEqual([
      ["PARAMOL 650 TAB", 35, "Strip"],
      ["CEFRIX 1GM INJ", 0, "Vial"],
      ["Dressing charges", -15, "NOS."],
      ["ORS SACHET", 10, "Pcs."],
    ]);
  });

  it("uses the Cl. Qty column, not other quantity columns", () => {
    const r = parseStockStatus(sample());
    expect(r.items[0]!.closingQty).toBe(35); // not Op.Qty 40 or Sale 15
  });

  it("stops at the Total row (which BUSY puts in the Unit column)", () => {
    expect(parseStockStatus(sample()).items.find((i) => i.name === "AFTER TOTAL")).toBeUndefined();
  });

  it("skips group headings without a quantity, and reports them", () => {
    expect(parseStockStatus(sample()).skipped).toEqual([{ row: 12, name: "ANTIBIOTICS", reason: "no closing quantity" }]);
  });

  it("adds up an item that appears twice", () => {
    const rows = sample();
    rows.splice(9, 0, ["paramol 650 tab", "Strip", 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0]);
    const r = parseStockStatus(rows);
    expect(r.items.find((i) => i.name === "PARAMOL 650 TAB")!.closingQty).toBe(40);
    expect(r.merged).toEqual(["paramol 650 tab"]);
  });

  it("accepts an 'As on' date and other header spellings", () => {
    const r = parseStockStatus([["Closing Stock As On 07-12-2026"], ["Item Name", "Closing Qty"], ["X", 2]]);
    expect(r.asOf).toBe("2026-12-07");
    expect(r.items).toEqual([{ name: "X", unit: null, closingQty: 2, ptrPaise: null, ptcPaise: null, row: 3 }]);
  });

  it("rejects files that aren't a stock report", () => {
    expect(() => parseStockStatus([["Name", "Phone"], ["A", "1"]])).toThrow(BusyParseError);
    expect(() => parseStockStatus([HEADER])).toThrow(/no item rows/);
  });
});

describe("planStockImport", () => {
  const items = parseStockStatus(sample()).items;
  const products: CatalogProduct[] = [
    { id: "p1", brand: "Paramol 650", busyName: "PARAMOL 650 TAB", inStock: false }, // remembered link
    { id: "p2", brand: "Cefrix 1g", busyName: null, inStock: true }, // no link yet
    { id: "p3", brand: "ORS Sachet", busyName: null, inStock: false }, // same name ignoring case
    { id: "p4", brand: "Gloves 7.0", busyName: null, inStock: true }, // not in the file
  ];

  it("matches by remembered BUSY name and by identical name", () => {
    const plan = planStockImport(items, products);
    expect(plan.matched.map((m) => [m.productId, m.after])).toEqual([
      ["p1", true],
      ["p3", true],
    ]);
    expect(plan.unmatched.map((u) => u.name)).toEqual(["CEFRIX 1GM INJ", "Dressing charges"]);
  });

  it("applies links and ignores chosen on the preview", () => {
    const plan = planStockImport(items, products, { "CEFRIX 1GM INJ": "p2", "Dressing charges": "ignore" });
    const cefrix = plan.matched.find((m) => m.productId === "p2")!;
    expect(cefrix).toMatchObject({ busyName: "CEFRIX 1GM INJ", before: true, after: false, newLink: true });
    expect(plan.ignored.map((i) => i.name)).toEqual(["Dressing charges"]);
    expect(plan.unmatched).toEqual([]);
  });

  it("treats zero or negative closing quantity as out of stock", () => {
    const plan = planStockImport(items, products, { "Dressing charges": "p4" });
    expect(plan.matched.find((m) => m.productId === "p4")!.after).toBe(false);
  });

  it("keeps or marks out products missing from the file, as chosen", () => {
    expect(planStockImport(items, products, {}, "keep").missing).toEqual([
      { productId: "p2", brand: "Cefrix 1g", before: true, after: true },
      { productId: "p4", brand: "Gloves 7.0", before: true, after: true },
    ]);
    expect(planStockImport(items, products, {}, "out").missing.every((m) => m.after === false)).toBe(true);
  });

  it("counts only real changes", () => {
    // p1 false→true, p3 false→true; missing kept
    expect(planStockImport(items, products).changes).toBe(2);
  });

  it("never links two BUSY items to the same product", () => {
    const plan = planStockImport(items, products, { "CEFRIX 1GM INJ": "p1" });
    expect(plan.matched.filter((m) => m.productId === "p1")).toHaveLength(1);
    expect(plan.unmatched.map((u) => u.name)).toContain("CEFRIX 1GM INJ");
  });

  it("compares names ignoring case, spacing and punctuation", () => {
    expect(nameKey(" Paramol-650  tab ")).toBe(nameKey("PARAMOL 650 TAB"));
  });
});

describe("readFirstSheet (.xlsx)", () => {
  it("reads a BUSY-style workbook with merged title cells and formulas", async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Sheet1");
    for (const row of sample()) ws.addRow(row);
    ws.mergeCells("A4:N4");
    ws.mergeCells("A5:N5");
    ws.getCell("L13").value = { formula: "5+5", result: 10 };
    const buf = await wb.xlsx.writeBuffer();
    const rows = await readFirstSheet(buf as ArrayBuffer);
    const r = parseStockStatus(rows);
    expect(r.asOf).toBe("2026-11-30");
    expect(r.items.find((i) => i.name === "ORS SACHET")!.closingQty).toBe(10);
  });

  it("explains when the file isn't an Excel workbook", async () => {
    await expect(readFirstSheet(new TextEncoder().encode("not excel").buffer as ArrayBuffer)).rejects.toThrow(/Excel \(\.xlsx\)/);
  });
});

describe("planStockImport with createNew", () => {
  const items = [
    { name: "PARAMOL 650", unit: "Strip", closingQty: 5, row: 2 },
    { name: "NEW SYRUP", unit: "Btl", closingQty: 3, row: 3 },
    { name: "OLD ITEM", unit: null, closingQty: 0, row: 4 },
    { name: "SERVICE CHARGE", unit: null, closingQty: -1, row: 5 },
  ];
  const products = [{ id: "p1", brand: "Paramol 650", busyName: null, inStock: false }];

  it("adds items that aren't matched, linked or ignored as new products", () => {
    const plan = planStockImport(items, products, { "SERVICE CHARGE": "ignore" }, "keep", true);
    expect(plan.matched.map((m) => m.brand)).toEqual(["Paramol 650"]);
    expect(plan.create.map((c) => c.name)).toEqual(["NEW SYRUP", "OLD ITEM"]);
    expect(plan.unmatched).toEqual([]);
    expect(plan.ignored.map((i) => i.name)).toEqual(["SERVICE CHARGE"]);
  });

  it("creates nothing when switched off, and everything when the price list is empty", () => {
    expect(planStockImport(items, products).create).toEqual([]);
    expect(planStockImport(items, [], {}, "keep", true).create).toHaveLength(4);
  });
});

describe("parseStockStatus prices (Agarwal Medical Hall layout)", () => {
  const header = ["Item Details", "Unit", "Op.Qty", "Avg.Price", "Op.Amt.", "Purc.", "Avg.Price", "Amt.In", "Sale", "Avg.Price", "Amt.Out", "Cl. Qty", "Price", "Cl. Amt."];
  const rows = [
    ["AGARWAL MEDICAL HALL"],
    ["Stock Status"],
    ["From 1-4-2026 to 1-12-2026"],
    header,
    ["ACEPTIK", "Units1", 1, 320.835, 320.835, 1, 319, 319, 1, 449.996, 449.996, 1, 319.918, 319.918],
    ["ALAMIN SN IV", "Units", 0, 0, 0, 15, 409.52, 6142.8, 15, 643.028, 9645.425, 0, 0, 0],
    ["ALIFER XT TAB", "Units", 5, 5.357, 26.785, 0, 0, 0, 0, 0, 0, 5, 5.357, 26.785],
    [null, "Totals", 7, null, 0, 16, null, 0, 16, null, 0, 6, null, 0],
  ];

  it("takes PTR from Price, PTC from the Avg.Price after Sale, stock from Cl. Qty; 0 means unknown", () => {
    const r = parseStockStatus(rows);
    expect(r.items).toEqual([
      { name: "ACEPTIK", unit: "Units1", closingQty: 1, ptrPaise: 31992, ptcPaise: 45000, row: 5 },
      { name: "ALAMIN SN IV", unit: "Units", closingQty: 0, ptrPaise: null, ptcPaise: 64303, row: 6 },
      { name: "ALIFER XT TAB", unit: "Units", closingQty: 5, ptrPaise: 536, ptcPaise: null, row: 7 },
    ]);
  });
});

describe("planStockImport with updatePrices", () => {
  const items = [
    { name: "A", unit: null, closingQty: 1, ptrPaise: 1000, ptcPaise: 1500, row: 2 },
    { name: "B", unit: null, closingQty: 1, ptrPaise: null, ptcPaise: 2000, row: 3 },
    { name: "C", unit: null, closingQty: 1, ptrPaise: 500, ptcPaise: 800, row: 4 },
    { name: "D", unit: null, closingQty: 1, row: 5 }, // stored before prices were read
  ];
  const products = [
    { id: "a", brand: "A", busyName: null, inStock: true, ptrPaise: null, ptcPaise: null },
    { id: "b", brand: "B", busyName: null, inStock: true, ptrPaise: 900, ptcPaise: 1800 },
    { id: "c", brand: "C", busyName: null, inStock: true, ptrPaise: 500, ptcPaise: 800 },
    { id: "d", brand: "D", busyName: null, inStock: true, ptrPaise: 100, ptcPaise: 200 },
  ];

  it("sets prices the file has and that differ; keeps prices the file lacks", () => {
    const plan = planStockImport(items, products, {}, "keep", false, true);
    const by = Object.fromEntries(plan.matched.map((m) => [m.brand, [m.newPtrPaise, m.newPtcPaise]]));
    expect(by).toEqual({ A: [1000, 1500], B: [null, 2000], C: [null, null], D: [null, null] });
    expect(plan.priceChanges).toBe(2);
  });

  it("changes no prices when switched off", () => {
    expect(planStockImport(items, products).priceChanges).toBe(0);
  });
});

