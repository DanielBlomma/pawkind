/** A PDF with one empty page that the API accepts (services/api/app/evidence/file.py). comment: a text in the file. */
export function pdfBytes(comment = "PawKind") {
  const objects = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>"];
  let file = `%PDF-1.4\n%${comment}\n`;
  const offsets: number[] = [];
  for (const [index, body] of objects.entries()) {
    offsets.push(file.length);
    file += `${index + 1} 0 obj\n${body}\nendobj\n`;
  }
  const table = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  const end = `trailer\n<</Root 1 0 R/Size 4>>\nstartxref\n${file.length}\n%%EOF\n`;
  return Buffer.from(`${file}xref\n0 4\n0000000000 65535 f \n${table}${end}`, "latin1");
}
