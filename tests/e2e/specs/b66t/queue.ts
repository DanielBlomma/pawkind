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

/** Selects the type of help and approves the item. */
export async function approveItem(item: Locator, locale: Loc) {
  const t = texts[locale].Moderation;
  await item.getByLabel(t.cause).selectOption("food");
  await item.getByRole("button", { name: t.approve, exact: true }).click();
  await expect(item).toHaveCount(0);
}
