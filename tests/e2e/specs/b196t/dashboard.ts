import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b12t";
import { editor } from "../b180/editor";
import { facts } from "./words";

/** From the editor to the dashboard of the demo shelter, with the link of the page. */
export async function openDashboard(page: Page, locale: Loc) {
  const { t, main } = editor(page, locale);
  await main.getByRole("link", { name: t.DraftEditor.backToDashboard }).click();
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
  await expect(main.getByRole("button", { name: t.Shelter.reset })).toBeEnabled();
}

/** The cards of the new campaign on the dashboard. */
export const cards = (page: Page) => page.getByRole("main").getByRole("listitem").filter({ hasText: facts.name });
