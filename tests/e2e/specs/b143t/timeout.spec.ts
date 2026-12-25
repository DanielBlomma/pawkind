import { expect, test } from "@playwright/test";

import { texts } from "../b19/login";
import { campaignUrl } from "./change";
import { filesOf } from "./files";
import { expectNote, imageOf, openDemo } from "./kit";

// B-143 (tester): the shelter does not wait forever.
test("error: an API that never answers gives the error after 15 seconds, and no file", async ({ page }) => {
  const files = filesOf(page);
  const kit = await openDemo(page, "en");
  await page.route(campaignUrl, () => {});
  const { button, note } = imageOf(kit, "square", "en");
  await button.click();
  await expectNote(note, texts.en.ShareKit.making);
  await expect(note).toHaveText(texts.en.ShareKit.notMade, { timeout: 20_000 });
  await expectNote(note, texts.en.ShareKit.notMade);
  expect(files).toEqual([]);
});
