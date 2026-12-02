import ExcelJS from "exceljs";
import { getActivePharmacy, getCurrentUser } from "@/lib/auth/current";
import { getStockImport } from "@/lib/admin/queries";
import type { BusyStockItem } from "@/lib/busy/stock-status";

// Price list template: the column headings the price list upload expects.
// With ?from=<stock upload id>, it's pre-filled with the item names from that Stock Status report (in-stock items
// first), so the pharmacy only adds manufacturer, generic name and prices. Reference columns are ignored on upload.
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Sign in first.", { status: 401 });

  let items: BusyStockItem[] = [];
  const from = new URL(request.url).searchParams.get("from");
  if (from) {
    const pharmacy = await getActivePharmacy(user);
    const imp = pharmacy ? await getStockImport(pharmacy.id, from) : null;
    if (!imp || imp.kind !== "stock") return new Response("Stock upload not found.", { status: 404 });
    items = [...(imp.items as BusyStockItem[])].sort((a, b) => Number(b.closingQty > 0) - Number(a.closingQty > 0) || a.name.localeCompare(b.name));
  }

  const wb = new ExcelJS.Workbook();
  const headings = ["Item Name", "Manufacturer", "Generic Name", "Pack", "PTR", "PTC"];
  const sheet = wb.addWorksheet("Price list");
  sheet.addRow(items.length ? [...headings, "Closing stock (reference)"] : headings);
  for (const it of items) sheet.addRow([it.name, null, null, null, null, null, it.closingQty]);
  sheet.columns = [{ width: 34 }, { width: 24 }, { width: 34 }, { width: 14 }, { width: 10 }, { width: 10 }, { width: 14 }];
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  const help = wb.addWorksheet("How to fill");
  [
    ["How to fill the price list"],
    [],
    ["1. For each item, fill Manufacturer, Generic Name (salt), PTR and PTC in rupees per pack. Pack is optional."],
    ["2. Keep Item Name exactly as in BUSY: the weekly Stock Status upload uses it to find each product."],
    ["3. Rows with no details are skipped, so you can fill the items you sell most first, upload, and add the rest later."],
    ["4. Upload at Products → Price list from BUSY, check the preview, then upload Stock Status again to set stock."],
    [],
    ["Example:", "DOLO 650 TAB", "Micro Labs", "Paracetamol 650 mg", "Strip of 15", 22.5, 33.6],
  ].forEach((r) => help.addRow(r));
  help.getRow(1).font = { bold: true, size: 13 };
  help.getColumn(1).width = 12;

  const body = await wb.xlsx.writeBuffer();
  return new Response(body, {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="${items.length ? "price-list-to-fill" : "price-list-template"}.xlsx"`,
      "cache-control": "private, no-store",
    },
  });
}
