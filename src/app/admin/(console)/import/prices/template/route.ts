import ExcelJS from "exceljs";
import { getCurrentUser } from "@/lib/auth/current";

// Blank price list template: the column headings the price list upload expects, with one example row on a
// second sheet (the upload reads only the first sheet, so the example is never imported).
export async function GET() {
  if (!(await getCurrentUser())) return new Response("Sign in first.", { status: 401 });

  const wb = new ExcelJS.Workbook();
  const headings = ["Item Name", "Manufacturer", "Generic Name", "Pack", "PTR", "PTC"];
  const sheet = wb.addWorksheet("Price list");
  sheet.addRow(headings).font = { bold: true };
  sheet.columns = [{ width: 32 }, { width: 24 }, { width: 36 }, { width: 16 }, { width: 10 }, { width: 10 }];
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  const example = wb.addWorksheet("Example (not imported)");
  example.addRow(headings).font = { bold: true };
  example.addRow(["DOLO 650 TAB", "Micro Labs", "Paracetamol 650 mg", "Strip of 15", 22.5, 33.6]);
  example.addRow([]);
  example.addRow(["Item Name: as in BUSY, so the weekly stock upload matches it. PTR and PTC in rupees per pack."]);
  example.columns = sheet.columns.map((c) => ({ width: c.width }));

  const body = await wb.xlsx.writeBuffer();
  return new Response(body, {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": 'attachment; filename="GoPharmacy-price-list-template.xlsx"',
      "cache-control": "private, no-store",
    },
  });
}
