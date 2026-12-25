import { expect, type Page } from "@playwright/test";

import { tablePhoto } from "../b122t/see";
import { stepText, texts, type Loc } from "../b12t";
import { fillFacts } from "../b12t-flow";
import { expectSaved } from "./saved";

/** The locators of the one editor of the campaign text (B-179) and of its live preview. */
export function editor(page: Page, locale: Loc) {
  const t = texts[locale];
  const main = page.getByRole("main");
  const preview = main.getByRole("region", { name: t.DraftEditor.preview, exact: true }).getByRole("article");
  const field = (part: "title" | "story" | "need") => main.getByLabel(t.DraftEditor.parts[part], { exact: true });
  return { t, main, preview, field, title: preview.getByRole("heading", { level: 2 }), button: (name: string) => main.getByRole("button", { name }) };
}

/** From the open step 1: a real photo and the facts of Luna, then Continue. */
export async function fillLuna(page: Page, locale: Loc) {
  const { t, main, button } = editor(page, locale);
  await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(tablePhoto("p4-blur.jpg"));
  await expect(main.getByRole("img", { name: t.NewCampaign.photoPreview })).toBeVisible();
  await button(t.NewCampaign.continue).click();
  await fillFacts(page, locale);
  await button(t.NewCampaign.continue).click();
}

/** From the open step 1 to step 3 of a new demo campaign for Luna. The draft is saved. */
export async function toStep3(page: Page, locale: Loc) {
  await fillLuna(page, locale);
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toContainText(stepText(locale, 3));
  await expectSaved(page, locale);
}
