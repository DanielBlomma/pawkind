import { expect, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { tablePhoto, type Upload } from "../b122t/see";
import { stepText, type Loc } from "../b12t";
import { fillFacts } from "../b12t-flow";
import { editor } from "../b180/editor";
import { saveStatus } from "../b180/saved";
import { readDemo } from "../demoStore";
import { expectNoSpace, fillStorage } from "./storage";
import { facts, parts, typed } from "./words";

/** From the open step 1 to step 3: a real photo and the facts. */
export async function toText(page: Page, locale: Loc, upload = tablePhoto("p4-blur.jpg")) {
  const { t, main, button } = editor(page, locale);
  await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(upload);
  await expect(main.getByRole("img", { name: t.NewCampaign.photoPreview })).toBeVisible();
  await button(t.NewCampaign.continue).click();
  await fillFacts(page, locale, facts);
  await button(t.NewCampaign.continue).click();
  await expect(main.getByRole("heading", { level: 1 })).toContainText(stepText(locale, 3));
}

/** The user sees the error of the save, and the demo store has no campaign of this test. */
export async function expectNotSaved(page: Page, locale: Loc) {
  await expect(saveStatus(page)).toHaveText(editor(page, locale).t.DraftEditor.saveStatus.failed);
  await expectSeen(saveStatus(page));
  expect(JSON.stringify(await readDemo(page))).not.toContain(facts.name);
}

/** The first save of a new demo campaign fails, because the storage is full. The shelter types its text in step 3. */
export async function failFirstSave(page: Page, locale: Loc, upload?: Upload) {
  const e = editor(page, locale);
  await page.goto(`/${locale}/shelters/new`);
  await fillStorage(page, "localStorage");
  await toText(page, locale, upload);
  for (const part of parts) await e.field(part).fill(typed[locale][part]);
  await expectNotSaved(page, locale);
  await expectNoSpace(page);
  return e;
}
