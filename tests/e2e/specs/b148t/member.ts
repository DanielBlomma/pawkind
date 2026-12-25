import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b75/shelter";
import { controls, saved } from "./controls";
import type { Card } from "./texts";

/** Types the about text and leaves the field: the page saves it. */
export async function writeAbout(page: Page, locale: Loc, about: string) {
  const edit = controls(page, locale);
  await edit.about.fill(about);
  await saved(page, "PUT", "about", () => edit.about.blur());
  await expect(page.locator("#edit-about-status")).toHaveText(texts[locale].ShelterEdit.saved);
}

/** Adds a card of a person who agrees to be shown. The last field is the name, so there is one save. */
export async function writeCard(page: Page, locale: Loc, { name, role, text = "" }: Card) {
  const edit = controls(page, locale);
  await edit.add.click();
  await edit.roles.last().fill(role);
  await edit.texts.last().fill(text);
  await edit.consents.last().check();
  await edit.names.last().fill(name);
  await saved(page, "POST", "team", () => edit.names.last().blur());
}

/** Changes the short text of the first card. */
export async function changeCardText(page: Page, locale: Loc, text: string) {
  const field = controls(page, locale).texts.first();
  await field.fill(text);
  await saved(page, "PUT", "team", () => field.blur());
}

export const removeCard = (page: Page, locale: Loc, name: string) =>
  saved(page, "DELETE", "team", () =>
    page.getByRole("button", { name: texts[locale].ShelterEdit.remove.replace("{name}", name), exact: true }).click(),
  );
