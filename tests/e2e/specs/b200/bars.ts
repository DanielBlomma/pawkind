import { expect, type Locator, type Page } from "@playwright/test";

import { decode } from "../b168t/decode";
import { mapParts } from "../b75map/map";

export type Bar = { percent: number; colours: string[] };

/** The #RRGGBB colours of the pixels on the middle line of a bar, without the 4 px at each rounded end. */
async function middleLine(decoder: Page, bar: Locator) {
  const { width, height, data } = await decode(decoder, (await bar.screenshot({ animations: "disabled" })).toString("base64"));
  const start = Math.floor(height / 2) * width;
  const hex = (pixel: number) => data.slice(pixel * 4, pixel * 4 + 3).map((part) => part.toString(16).padStart(2, "0"));
  return Array.from({ length: width - 8 }, (_, x) => `#${hex(start + 4 + x).join("")}`);
}

/** Selects Paws Haven KL in the map list, and reads the percent text and the drawn colours of each bar on its card. */
export async function readBars(page: Page): Promise<Bar[]> {
  const { map, row, card } = mapParts(page);
  await row("paws-haven-kl").click();
  await expect(card).toHaveText("Paws Haven KL");
  const decoder = await page.context().newPage();
  const bars: Bar[] = [];
  for (const entry of await map.locator(".map-entry").all()) {
    const percent = parseInt(await entry.locator(".map-entry-percent").innerText(), 10);
    bars.push({ percent, colours: await middleLine(decoder, entry.locator(".map-entry-bar")) });
  }
  await decoder.close();
  return bars;
}
