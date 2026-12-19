import type { Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/** Types a new title in the editor and pushes Preview. */
export async function editTitle(page: Page, title: string, locale: Loc = "en") {
  const t = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  await main.getByLabel(t.parts.title).fill(title);
  await main.getByRole("button", { name: t.preview }).click();
}

/** The heading of the campaign in the preview. */
export const previewTitle = (page: Page) => page.getByRole("main").getByRole("article").getByRole("heading");

/** The card of the campaign with this title on the dashboard. */
export const cardOf = (page: Page, title: string) =>
  page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading", { name: title }) });
