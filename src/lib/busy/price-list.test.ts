import { describe, expect, it } from "vitest";
import { guessCategory, guessForm, parsePriceList, planPriceImport, type PriceCatalogProduct } from "./price-list";
import { BusyParseError, type Cell } from "./stock-status";

const titles: Cell[][] = [["AGARWAL MEDICAL HALL"], ["List of Items"], []];

describe("parsePriceList", () => {
  it("reads BUSY-style headings and converts rupees to paise", () => {
    const rows: Cell[][] = [
      ...titles,
      ["Item Name", "Company", "Salt", "Packing", "Purc. Price", "MRP", "Group"],
      ["DOLO 650 TAB", "Micro Labs", "Paracetamol 650mg", "Strip of 15", 22.5, "33.60", "Tablets"],
      ["ALAMIN SN IV", "Albert David", "Amino acids", "500 ml", "409.52", 643, ""],
      ["Totals", null, null, null, null, null, null],
      ["AFTER TOTAL", "X", "Y", "1", 1, 2, ""],
    ];
    const r = parsePriceList(rows);
    expect(r.problems).toEqual([]);
    expect(r.columns).toMatchObject({ name: "Item Name", manufacturer: "Company", generic: "Salt", pack: "Packing", ptr: "Purc. Price", ptc: "MRP" });
    expect(r.items).toEqual([
      { name: "DOLO 650 TAB", manufacturer: "Micro Labs", generic: "Paracetamol 650mg", pack: "Strip of 15", ptrPaise: 2250, ptcPaise: 3360, category: "medicine", form: "tablet", row: 5 },
      { name: "ALAMIN SN IV", manufacturer: "Albert David", generic: "Amino acids", pack: "500 ml", ptrPaise: 40952, ptcPaise: 64300, category: "medicine", form: "infusion", row: 6 },
    ]);
  });

  it("prefers an explicit PTC column over MRP, and accepts the template headings", () => {
    const r = parsePriceList([["Brand name", "Generic name", "Manufacturer", "Pack", "PTR", "MRP", "PTC"], ["X", "x", "M", "1", "10", "20", "18"]]);
    expect(r.columns.ptc).toBe("PTC");
    expect(r.items[0]).toMatchObject({ ptrPaise: 1000, ptcPaise: 1800 });
  });

  it("uses the unit as the pack when there is no pack column, and null when there is neither", () => {
    expect(parsePriceList([["Item Name", "Company", "Salt", "Unit", "Purchase Price", "MRP"], ["A", "M", "g", "Pcs.", 1, 2]]).items[0]!.pack).toBe("Per Pcs.");
    expect(parsePriceList([["Item Name", "Company", "Salt", "Purchase Price", "MRP"], ["A", "M", "g", 1, 2]]).items[0]!.pack).toBeNull();
  });

  it("lists rows with missing values or duplicate names as problems instead of importing them", () => {
    const r = parsePriceList([
      ["Item Name", "Company", "Salt", "Purchase Price", "MRP"],
      ["GOOD", "M", "g", "1,250.50", "₹ 1,400"],
      ["NO SALT", "M", "", 1, 2],
      ["NO PRICES", "M", "g", 0, "-"],
      ["good", "M2", "g2", 3, 4],
    ]);
    expect(r.items.map((i) => [i.name, i.ptrPaise, i.ptcPaise])).toEqual([["GOOD", 125050, 140000]]);
    expect(r.problems).toEqual([
      { row: 3, name: "NO SALT", reason: "no generic name" },
      { row: 4, name: "NO PRICES", reason: "no PTR, PTC" },
      { row: 5, name: "good", reason: "listed twice; row 2 was used" },
    ]);
  });

  it("explains which required columns are missing", () => {
    expect(() => parsePriceList([["Item Name", "MRP", "Purchase Price"], ["A", 1, 2]])).toThrow(/no Manufacturer \(Company\), Generic name \(Salt\) column/);
    expect(() => parsePriceList([["Item Details", "Unit", "Cl. Qty"], ["A", "Pcs", 2]])).toThrow(BusyParseError);
  });

  it("recognises a Stock Status report and says where it belongs", () => {
    const stock: Cell[][] = [["Stock Status"], ["Item Details", "Unit", "Op.Qty", "Avg.Price", "Cl. Qty", "Price"], ["AB GEL", "Units", 2, 142.86, 4, 150]];
    expect(() => parsePriceList(stock)).toThrow(/This is BUSY's Stock Status report/);
    expect(() => parsePriceList([["Something", "Else"], ["a", 1]])).toThrow(/Couldn't find the column headings/);
  });

  it("counts rows with nothing filled in separately, so a half-done template can be uploaded", () => {
    const head = ["Item Name", "Manufacturer", "Generic Name", "Pack", "PTR", "PTC", "Closing stock (reference)"];
    const r = parsePriceList([head, ["DONE", "M", "g", "", 1, 2, 5], ["TODO 1", null, null, null, null, null, 3], ["TODO 2", "", "", "", "", "", 0], ["HALF", "M", "", "", "", "", 1]]);
    expect(r.items.map((i) => i.name)).toEqual(["DONE"]);
    expect(r.blank).toBe(2);
    expect(r.problems).toEqual([{ row: 5, name: "HALF", reason: "no generic name, PTR, PTC" }]);
    expect(() => parsePriceList([head, ["TODO", null, null, null, null, null, 1]])).toThrow(/None of the 1 items have their details filled in yet/);
  });
});

describe("guessForm / guessCategory", () => {
  it.each([
    ["DOLO 650 TAB", "tablet"],
    ["ZIFI XL INJ", "vial"],
    ["ADRENALINE AMP", "ampoule"],
    ["DNS 500ML", "infusion"],
    ["ANAFORTAN SYP", "jar"],
    ["SILVEREX OINT TUBE", "jar"],
    ["ALKAPAC SACHET", "sachet"],
    ["ABDOMINAL BELT", "device"],
    ["IV CANNULA 20G", "syringe"],
  ])("%s → %s", (name, form) => expect(guessForm(name)).toBe(form));

  it("uses the item group, then the form", () => {
    expect(guessCategory("tablet", "SURGICAL ITEMS")).toBe("device");
    expect(guessCategory("jar", "Health Supplements")).toBe("nutraceutical");
    expect(guessCategory("syringe", "")).toBe("device");
    expect(guessCategory("tablet", "")).toBe("medicine");
  });
});

describe("planPriceImport", () => {
  const product = (over: Partial<PriceCatalogProduct>): PriceCatalogProduct => ({
    id: "p1",
    brand: "Dolo 650",
    busyName: null,
    generic: "Paracetamol 650mg",
    manufacturer: "Micro Labs",
    pack: "Strip of 15",
    ptrPaise: 2250,
    ptcPaise: 3360,
    ...over,
  });
  const row = { name: "DOLO 650", manufacturer: "Micro Labs", generic: "Paracetamol 650mg", pack: "Strip of 15", ptrPaise: 2250, ptcPaise: 3360, category: "medicine" as const, form: "tablet" as const, row: 2 };

  it("matches by remembered BUSY name, then brand, ignoring case and punctuation", () => {
    expect(planPriceImport([row], [product({})])).toMatchObject({ create: [], update: [], unchanged: 1 });
    expect(planPriceImport([{ ...row, name: "DOLO-650 TAB" }], [product({ busyName: "Dolo 650 tab" })]).unchanged).toBe(1);
  });

  it("describes price and detail changes, and leaves the pack alone when the file has none", () => {
    const plan = planPriceImport([{ ...row, ptcPaise: 3500, pack: null, manufacturer: "Micro Labs Ltd" }], [product({})]);
    expect(plan.update).toHaveLength(1);
    expect(plan.update[0]!.changes).toEqual(["PTC ₹33.60 → ₹35.00", "manufacturer → Micro Labs Ltd"]);
  });

  it("creates items that aren't on the price list, and flags PTC below PTR", () => {
    const plan = planPriceImport([{ ...row, name: "NEW ITEM", ptrPaise: 500, ptcPaise: 400 }], [product({})]);
    expect(plan.create.map((c) => c.name)).toEqual(["NEW ITEM"]);
    expect(plan.ptcBelowPtr.map((c) => c.name)).toEqual(["NEW ITEM"]);
  });
});
