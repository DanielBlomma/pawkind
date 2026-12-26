import path from "node:path";

import type { Page } from "@playwright/test";

import type { Loc } from "../b75/shelter";
import { placesOf } from "../b197/places";
import { expectStatus } from "../b197/upload";

const names: Record<Loc, string[]> = { en: ["k3", "k3-person"], ms: ["k3-ms", "k3-ms-person"] };

/** The member sees the text at the two widths. The pictures go to BEVIS_DIR, only when it is set. */
export async function shoot(page: Page, locale: Loc, at: number, text: string) {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const place = placesOf(page, locale)[at];
    await place.status.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await expectStatus(place, text, true);
    const dir = process.env.BEVIS_DIR;
    if (dir) await page.screenshot({ path: path.join(dir, `${names[locale][at]}-${width}.png`) });
  }
}
