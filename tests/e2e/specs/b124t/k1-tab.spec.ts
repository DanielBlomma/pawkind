import { expect } from "@playwright/test";

import { texts } from "../b12t";
import { luna, openDraft } from "../b13t";
import { test } from "../consoleErrors";
import { expectParts } from "./drafts";

const facts = { name: luna.name, age: luna.age, care: luna.care, money: "RM\u00a01,500" };

/**
 * B-124 criterion 1: a draft of the demo tab has the template text of the page language, so its parts have the spell
 * check in that language. The same draft opens on the en page and then on the ms page.
 */
test("a tab draft has lang en on the en page and lang ms on the ms page, with the text of that language", async ({ page }) => {
  await openDraft(page, "en");
  await expectParts(page, "en", "en", facts);
  await page.goto(page.url().replace("/en/", "/ms/"));
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText(texts.ms.DraftEditor.editTitle);
  await expectParts(page, "ms", "ms", facts);
});
