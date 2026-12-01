import ExcelJS from "exceljs";
import { BusyParseError, type Cell } from "./stock-status";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** First worksheet of an .xlsx file as a matrix of plain values (formulas → results, rich text → text). */
export async function readFirstSheet(data: ArrayBuffer): Promise<Cell[][]> {
  if (data.byteLength > MAX_UPLOAD_BYTES) throw new BusyParseError("The file is larger than 5 MB.");
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(data);
  } catch {
    throw new BusyParseError("Couldn't read this file. Upload the Excel (.xlsx) file exported from BUSY. If BUSY saved .xls, open it in Excel and save as .xlsx.");
  }
  const ws = wb.worksheets[0];
  if (!ws) throw new BusyParseError("The Excel file has no sheets.");

  const rows: Cell[][] = [];
  ws.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    const out: Cell[] = [];
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      out[col - 1] = plain(cell.value);
    });
    rows[rowNumber - 1] = out;
  });
  for (let i = 0; i < rows.length; i++) rows[i] ??= [];
  return rows;
}

function plain(v: ExcelJS.CellValue): Cell {
  if (v === null || v === undefined) return null;
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean" || v instanceof Date) return v;
  if (typeof v === "object") {
    if ("result" in v) return plain(v.result as ExcelJS.CellValue);
    if ("richText" in v) return v.richText.map((t) => t.text).join("");
    if ("text" in v && typeof v.text === "string") return v.text;
    if ("error" in v) return null;
  }
  return null;
}
