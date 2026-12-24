import { expect, type Locator } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { fill } from "../b66/public";

/** The queue item shows this state of the translation (pending, ready or failed), in the language of the page. */
export async function showsState(item: Locator, locale: Loc, state: "pending" | "ready" | "failed") {
  const t = texts[locale];
  const other = locale === "en" ? "ms" : "en";
  const names = { language: t.Languages[other], original: t.Languages[locale] };
  await expect(item).toContainText(fill(t.Moderation.translation[state], names));
}

/** The item shows that the translation runs, and its Approve button is disabled. */
export async function showsPending(item: Locator, locale: Loc) {
  await showsState(item, locale, "pending");
  await expect(item.getByRole("button", { name: texts[locale].Moderation.approve, exact: true })).toBeDisabled();
}

/** Selects the type of help and approves the item. */
export async function approveItem(item: Locator, locale: Loc) {
  const t = texts[locale].Moderation;
  await item.getByLabel(t.cause).selectOption("food");
  await item.getByRole("button", { name: t.approve, exact: true }).click();
  await expect(item).toHaveCount(0);
}

/** Pictures of the screen at 1280 and 390 CSS px with the part in the middle, in BEVIS_DIR, only when it is set. */
export async function itemPictures(item: Locator, name: string) {
  const dir = process.env.BEVIS_DIR;
  for (const width of dir ? [1280, 390] : []) {
    await item.page().setViewportSize({ width, height: 900 });
    await item.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await item.page().screenshot({ path: `${dir}/${name}-${width}.png` });
  }
}
