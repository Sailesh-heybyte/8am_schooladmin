import writeExcelFile from "write-excel-file/browser";

const toCell = (value, header = false) => ({
  value: value === null || value === undefined ? "" : String(value),
  type: String,
  fontWeight: header ? "bold" : undefined,
});

export async function downloadExcel(fileName, headers, rows) {
  const sheetData = [
    headers.map((header) => toCell(header, true)),
    ...rows.map((row) => headers.map((_, index) => toCell(row[index]))),
  ];

  await writeExcelFile(sheetData).toFile(fileName);
}

export function toExcelFileName(title, suffix = "responses") {
  const base = String(title || "form")
    .trim()
    .replace(/[^\w-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return `${base || "form"}-${suffix}.xlsx`;
}
