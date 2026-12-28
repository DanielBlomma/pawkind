import { expect } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { texts } from "../b19/login";
import { test } from "../consoleErrors";
import { sentWithFile } from "./api";

/** B-156 with #3112: the demo queue has no link to a file and sends no request for one. */
for (const locale of ["en", "ms"] as const) {
  test(`${locale}: each demo campaign says that its file is not available`, async ({ page }) => {
    const sent = sentWithFile(page);
    const t = texts[locale].Moderation;
    await page.goto(`/${locale}/moderation/demo`);
    const items = page.getByRole("main").locator(".moderation-evidence > li");
    await expect(items).toHaveCount(2);
    for (const item of await items.all()) await expectSeen(item.getByText(t.evidenceMissing, { exact: true }));
    await expect(page.locator('main a[href*="evidence"], main a[download]')).toHaveCount(0);
    await expect(page.getByText(t.evidenceHint)).toHaveCount(0);
    expect(sent).toEqual([]);
  });
}
