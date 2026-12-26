import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b12t";
import { editor } from "./editor";
import { expectSaved, saveStatus } from "./saved";

const story = {
  en: ["Luna came to us in the rain.", "Luna sleeps in the sun."],
  ms: ["Luna datang ketika hujan.", "Luna tidur di bawah matahari."],
};

/** B-180 criterion 3: Saving, then Saved; a reload keeps the text, also a reload just after the last key. Gives the text. */
export async function savesAndReloads(page: Page, locale: Loc) {
  const { t, field, preview } = editor(page, locale);
  const [first, second] = story[locale];
  await field("story").fill("");
  await field("story").pressSequentially(first);
  await expect(saveStatus(page)).toHaveText(t.DraftEditor.saveStatus.saving);
  await expect(field("story")).toBeFocused();
  await expectSaved(page, locale);
  await page.reload();
  await expect(field("story")).toHaveValue(first);

  await field("story").fill(second);
  await page.reload();
  await expect(field("story")).toHaveValue(second);
  await expect(preview).toContainText(second);
  await expectSaved(page, locale);
  return second;
}
