import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b12t";
import { drafts } from "../b28t/texts";
import { editor } from "./editor";

const own = { en: "Luna came to us in the rain.", ms: "Luna datang ketika hujan." };
/** The fixed story texts with the facts of Luna, in the sequence of the panel. */
export const stories = (locale: Loc) => [drafts[locale].ai[1], drafts[locale].template[1]];

/** The panel of the text suggestions. */
export function panelOf(page: Page, locale: Loc) {
  const { t, main } = editor(page, locale);
  const panel = main.getByRole("region", { name: t.TextSuggestions.title });
  const items = panel.getByRole("listitem");
  return { t: t.TextSuggestions, panel, items, texts: items.locator("p:first-child"), use: items.first().getByRole("button", { name: t.TextSuggestions.use }) };
}

/**
 * Criterion 2 of B-180: the shelter types and stops, and a few seconds later the panel has the two suggestions. One push
 * puts the first one into the field and the preview. ready: before the push.
 */
export async function typesAndAccepts(page: Page, locale: Loc, ready: () => Promise<void>) {
  const { field, preview } = editor(page, locale);
  const { texts, use } = panelOf(page, locale);
  await field("story").fill("");
  await field("story").pressSequentially(own[locale]);
  await expect(texts).toHaveText(stories(locale), { timeout: 3000 });
  await expect(field("story")).toHaveValue(own[locale]);
  await ready();
  await use.click();
  const [text] = stories(locale);
  await expect(field("story")).toHaveValue(text);
  await expect(field("story")).toBeFocused();
  await expect(preview.getByText(text, { exact: true })).toBeVisible();
  return { own: own[locale], text };
}
