import { readFileSync } from "node:fs";

import { expect, type Locator, type Page } from "@playwright/test";

import { texts, type Loc } from "../b12t";

export type Upload = { name: string; mimeType: string; buffer: Buffer };

/** A test photo of docs/photo-tips.md, from the photos folder. */
export const tablePhoto = (name: string): Upload => ({
  name,
  mimeType: "image/jpeg",
  buffer: readFileSync(new URL(`./photos/${name}`, import.meta.url)),
});

/** The user sees the element: drawn, not transparent, not hidden, with a size above 0. */
export async function expectSeen(element: Locator) {
  await expect(element).toBeVisible();
  const seen = await element.evaluate((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
  const box = await element.boundingBox();
  expect([seen, box!.width > 0, box!.height > 0]).toEqual([true, true, true]);
}

/** The region "Photo tips Suggestion" of step 1 of a new campaign (B-179). */
export function tipsRegion(page: Page, locale: Loc) {
  const t = texts[locale].PhotoTips;
  return page.getByRole("main").getByRole("region", { name: `${t.title} ${t.suggestion}`, exact: true });
}

/** The tips are advice only: no number or score, no meter, and no control. */
export async function expectAdviceOnly(region: Locator) {
  await expect(region).not.toContainText(/\d|%|score|skor|rating|markah|★/i);
  await expect(region.locator("meter, progress, [role=meter], [role=progressbar]")).toHaveCount(0);
  await expect(region.locator("button, a, input, select, textarea")).toHaveCount(0);
}
