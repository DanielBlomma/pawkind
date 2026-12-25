import { readFileSync } from "node:fs";

/** The body rows of the table under the heading of docs/photo-tips.md, as trimmed cells. */
export function rows(heading: string) {
  const doc = readFileSync(new URL("../../../../docs/photo-tips.md", import.meta.url), "utf8");
  const lines = doc.split(`## ${heading}\n`)[1].split("\n## ")[0].split("\n").filter((l) => l.startsWith("|"));
  return lines.slice(2).map((line) => line.slice(1, -1).split("|").map((cell) => cell.trim()));
}
