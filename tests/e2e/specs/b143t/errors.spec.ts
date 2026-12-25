import { expect, test, type Page } from "@playwright/test";

import { texts } from "../b19/login";
import { campaignUrl, faults } from "./change";
import { factsOf } from "./facts";
import { expectFile } from "./file";
import { imageOf, milo, openDemo, sizes } from "./kit";
import { push } from "./push";
import { record } from "./record";

const filesOf = (page: Page) => {
  const files: string[] = [];
  page.on("download", (file) => files.push(file.suggestedFilename()));
  return files;
};

// B-143 (tester): without the campaign or its photo, the shelter sees an error and no file comes. The next push after the
// fault gives the correct file. Each failed request logs a console error, so this spec has no console check.
for (const [index, [what, url, answer]] of faults.entries()) {
  const locale = index % 2 ? "ms" : "en";
  test(`error /${locale}: ${what}, so each push shows the error and gives no file`, async ({ page }) => {
    await record(page);
    const files = filesOf(page);
    const kit = await openDemo(page, locale);
    await page.route(url, answer);
    for (const size of sizes) {
      const { button, note } = imageOf(kit, size, locale);
      await button.click();
      await expect(note).toHaveText(texts[locale].ShareKit.notMade);
      await expect(note).toBeInViewport();
      await expect(button).toBeEnabled();
    }
    expect(files).toEqual([]);
    await page.unroute(url);
    const facts = await factsOf(page, milo, locale);
    for (const size of sizes) await expectFile(page, await push(page, kit, size, locale), size, facts);
    expect(files).toHaveLength(2);
  });
}

test("error: an API that never answers gives the error after 15 seconds, and no file", async ({ page }) => {
  const files = filesOf(page);
  const kit = await openDemo(page, "en");
  await page.route(campaignUrl, () => {});
  const { button, note } = imageOf(kit, "square", "en");
  await button.click();
  await expect(note).toHaveText(texts.en.ShareKit.making);
  await expect(note).toHaveText(texts.en.ShareKit.notMade, { timeout: 20_000 });
  expect(files).toEqual([]);
});
