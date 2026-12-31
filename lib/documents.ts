import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import ExcelJS from "exceljs";
import { extractText, getDocumentProxy } from "unpdf";

export type Doc =
  | { kind: "pdf"; name: string; base64: string; pages: string[] }
  | { kind: "sheet"; name: string; cells: Record<string, string> }
  | { kind: "text"; name: string; text: string };

export async function loadDocument(path: string): Promise<Doc> {
  const name = basename(path);
  const bytes = await readFile(path);
  if (name.toLowerCase().endsWith(".pdf")) {
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const { text } = await extractText(pdf, { mergePages: false });
    return { kind: "pdf", name, base64: bytes.toString("base64"), pages: text };
  }
  if (name.toLowerCase().endsWith(".xlsx")) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes as unknown as Parameters<typeof wb.xlsx.load>[0]);
    const cells: Record<string, string> = {};
    wb.eachSheet((ws) => ws.eachRow((row) => row.eachCell((cell) => {
      // Raw values, so $7,200,000 is read as 7200000 and nothing is lost to formatting.
      const v = cell.result ?? cell.value;
      cells[`${ws.name}!${cell.address}`] = v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === "object" ? cell.text : String(v);
    })));
    return { kind: "sheet", name, cells };
  }
  throw new Error(`${name} is not a PDF or an .xlsx spreadsheet`);
}
