import { expect, type Page } from "@playwright/test";

import { createdAt, draftId } from "../b13-seed";
import type { Loc } from "../b12t";
import { photo } from "../b12t";
import { setDemo } from "../demoStore";
import { editor } from "../b180/editor";

export const lunaFacts = { animalName: "Luna", species: "cat", age: "3 years", careNeed: "Eye surgery", target: 1500 };

/** Puts one demo draft in the store one time, so that a reload finds the text of the app, and opens its page. */
export async function openDemo(page: Page, locale: Loc, facts: object = lunaFacts) {
  await page.goto(`/${locale}/shelters/demo`);
  const { buffer } = await photo(page);
  const image = `data:image/png;base64,${buffer.toString("base64")}`;
  await setDemo(page, [{ id: draftId, ...facts, evidenceName: "vet.pdf", photo: image, createdAt, status: "draft" }]);
  await page.goto(`/${locale}/shelters/drafts/${draftId}`);
  const e = editor(page, locale);
  await expect(e.field("story")).toBeEnabled();
  return e;
}

/** The page has no sideways scroll. */
export async function expectNoSideScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}

/** 1280 px: side is next to box and level with it. 390 px: it is below box. */
export async function expectPlace(page: Page, box: { x: number; y: number; width: number; height: number }, side: typeof box) {
  const next = [side.x >= box.x + box.width, side.y < box.y + box.height && side.y + side.height > box.y];
  if (page.viewportSize()!.width === 1280) expect(next).toEqual([true, true]);
  else expect(side.y).toBeGreaterThanOrEqual(box.y + box.height);
}
