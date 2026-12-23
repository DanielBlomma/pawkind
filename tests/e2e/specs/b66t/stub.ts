import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { approvedShelter, saveInApi } from "../b22/steps";

/** The text that the model stub of the e2e worker translates (tests/e2e/stubWorker.py). */
export const source = {
  en: { story: "Kiki is a calm cat of 2 years. She needs eye surgery.", need: "RM 300 pays for the surgery of Kiki." },
  ms: { story: "Kiki ialah kucing yang tenang berumur 2 tahun. Dia perlu pembedahan mata.", need: "RM 300 membayar untuk pembedahan Kiki." },
};
export type Marker = "Stubok" | "Stubfact" | "Stubbad" | "Stubfail" | "Stubhold";

/** A unique title with the marker word that selects the reply of the stub. */
export const titleOf = (marker: Marker, locale: Loc) => `${marker} Kiki ${locale} ${Date.now()}`;

/** The title that the stub gives in the other language. */
export const translatedTitle = (title: string, locale: Loc) => `${locale === "en" ? "Bantu" : "Help"} ${title}`;

/** Types the three parts in the editor, then pushes Preview. */
export async function writeParts(page: Page, locale: Loc, title: string, parts = source[locale]) {
  const t = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  await main.getByLabel(t.parts.title).fill(title);
  await main.getByLabel(t.parts.story).fill(parts.story);
  await main.getByLabel(t.parts.need).fill(parts.need);
  await main.getByRole("button", { name: t.preview }).click();
}

/** A new approved shelter saves a campaign with a photo and writes the text of the stub. Gives the id. */
export async function stubDraft(page: Page, locale: Loc, title: string) {
  await approvedShelter(page, locale);
  const id = await saveInApi(page, locale);
  await expect(page.getByRole("main").getByRole("textbox")).toHaveCount(3);
  await writeParts(page, locale, title);
  await expect(page.getByRole("main").getByRole("button", { name: texts[locale].DraftEditor.send })).toBeVisible();
  return id;
}
