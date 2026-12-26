import { expect, type Page } from "@playwright/test";

import { pdf, stepText, texts, type Loc } from "../b12t";
import { expectSeen, type Upload } from "./see";
import { leaveSaved } from "../b180/saved";

/** Selects the file at step 1 of a new campaign. */
export async function select(page: Page, locale: Loc, file: Upload) {
  await page.getByRole("main").getByLabel(texts[locale].NewCampaign.photoLabel).setInputFiles(file);
}

/** Step 1 shows the preview of the photo and no error, and Continue opens step 2. It gives the src of the preview. */
export async function acceptPhoto(page: Page, locale: Loc) {
  const [t, main] = [texts[locale].NewCampaign, page.getByRole("main")];
  const preview = main.getByRole("img", { name: t.photoPreview });
  await expectSeen(preview);
  await expect(main.getByText(t.errors.photoType)).toHaveCount(0);
  const src = await preview.getAttribute("src");
  expect(src).toMatch(/^data:image\/jpeg;base64,/);
  await main.getByRole("button", { name: t.continue }).click();
  await expect(main.locator("h1")).toContainText(stepText(locale, 2));
  return src;
}

/** From step 2: the facts of the animal, the saved draft, then "Edit draft". */
export async function toEditor(page: Page, locale: Loc, name: string, species: "cat" | "dog") {
  const [t, main] = [texts[locale].NewCampaign, page.getByRole("main")];
  await main.getByLabel(t.animalNameLabel).fill(name);
  await main.getByLabel(t.species[species]).check();
  await main.getByLabel(t.careNeedLabel).fill("Vet check");
  await main.getByLabel(t.targetLabel).fill("500");
  await main.getByLabel(t.evidenceLabel).setInputFiles(pdf);
  await main.getByRole("button", { name: t.continue }).click();
  await leaveSaved(page, locale);
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
  await main.getByRole("link", { name: texts[locale].DraftEditor.editLink }).click();
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(texts[locale].DraftEditor.editTitle);
}
