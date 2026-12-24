import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "./shelter";

/** The controls of the edit mode on the page. */
export function editControls(page: Page, locale: Loc = "en") {
  const t = texts[locale].ShelterEdit;
  const main = page.getByRole("main");
  return {
    about: main.getByRole("textbox", { name: t.about }),
    add: main.getByRole("button", { name: new RegExp(`^${t.add}`) }),
    names: main.getByRole("textbox", { name: t.name, exact: true }),
    roles: main.getByRole("textbox", { name: t.role, exact: true }),
    consents: main.getByRole("checkbox", { name: t.consent }),
    place: main.getByLabel(t.place, { exact: true }),
    any: main.locator("input, textarea, select"),
  };
}

/** Waits until the edit controls show: they come after the hydration (#2413). */
export async function openEdit(page: Page, path: string, locale: Loc = "en") {
  await page.goto(path);
  await expect(editControls(page, locale).about).toBeVisible();
  return editControls(page, locale);
}
