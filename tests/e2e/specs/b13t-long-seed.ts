import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "./b12t";

/** A 1×1 PNG photo as a data URL, as the form keeps it. */
const photo =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

/**
 * Keeps one demo draft in the tab, with a care need of 1,000 characters, and opens its editor. Since B-22, step 2 keeps
 * a care need of 300 characters or fewer (the limit of the API), so only a draft of the tab from before can have it.
 */
export async function openLongDraft(page: Page, locale: Loc) {
  const draft = { id: "long-care-test", animalName: "Luna", species: "cat", age: "3 years", careNeed: "c".repeat(1000) };
  const list = JSON.stringify([{ ...draft, target: 1500, evidenceName: "vet.pdf", photo }]);
  await page.goto(`/${locale}/shelters/demo`);
  await page.evaluate((value) => sessionStorage.setItem("pawkind-new-campaigns", value), list);
  await page.goto(`/${locale}/shelters/drafts/${draft.id}`);
  const t = texts[locale].DraftEditor;
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText(t.editTitle);
}
