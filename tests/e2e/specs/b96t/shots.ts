import type { Page } from "@playwright/test";

import { partBox, parts, type Part } from "./parts";

/** A picture of each part of Discover, with the API fields masked (the same options as the picture test). */
export async function partShots(page: Page, side: keyof Omit<Part, "name">) {
  await page.evaluate(() => document.fonts.ready);
  const shots: Buffer[] = [];
  for (const part of parts) {
    const clip = await partBox(page, part[side]);
    const options = { fullPage: true, clip, animations: "disabled", caret: "hide" } as const;
    shots.push(await page.screenshot({ ...options, mask: [page.locator("[data-pk-mask]")] }));
  }
  return shots;
}
