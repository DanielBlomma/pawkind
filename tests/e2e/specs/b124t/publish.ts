import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b12t";
import { before, expectFields } from "./fields";
import { typeOver } from "./limits";

/**
 * From the demo dashboard: Edit draft, each part at 1,000 characters, preview, Approve and publish. The card of the
 * campaign is Published. care: the care need, which the need part shows as a source fact.
 */
export async function publishAtMax(page: Page, locale: Loc, care: string) {
  const d = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  const label = (name: string) => main.getByLabel(name, { exact: true });
  await main.getByRole("link", { name: d.editLink }).click();
  await expectFields(page, before.draft);
  await expect(label(d.parts.need)).toHaveAccessibleDescription(new RegExp(care));
  const title = await typeOver(label(d.parts.title), 1000, "T");
  const story = await typeOver(label(d.parts.story), 1000, "S");
  const need = await typeOver(label(d.parts.need), 1000, "M");
  await main.getByRole("button", { name: d.preview }).click();
  await expect(main.getByRole("article").getByRole("heading", { level: 2 })).toHaveText(title);
  for (const text of [story, need]) await expect(main.getByRole("article")).toContainText(text);
  await main.getByRole("button", { name: d.approve }).click();
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
  const card = main.getByRole("listitem").filter({ hasText: title });
  await expect(card).toContainText(texts[locale].Shelter.status.published);
}
