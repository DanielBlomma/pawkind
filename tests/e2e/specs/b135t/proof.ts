import { appendFileSync } from "node:fs";

import type { Page } from "@playwright/test";

const dir = process.env.BEVIS_DIR;
const width = (page: Page) => page.viewportSize()!.width;

/** One picture of the step goes to BEVIS_DIR, only when it is set. */
export async function proofPicture(page: Page, name: string) {
  if (dir) await page.screenshot({ path: `${dir}/${name}-${width(page)}.png` });
}

/** The times of the steps go to a text file in BEVIS_DIR, only when it is set. */
export function saveTimes(page: Page, lines: string[]) {
  if (dir) appendFileSync(`${dir}/times-${width(page)}.txt`, `${lines.join("\n")}\n`);
}
