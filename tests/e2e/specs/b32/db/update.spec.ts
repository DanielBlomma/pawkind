import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { makeMember } from "../../b19/accounts";
import { locales, logIn, texts } from "../../b19/login";
import { deleteUpdates, updateEvents } from "../db";
import { campaign, donorSees } from "../donor";

// B-32 T1 criterion 1: an update shows to the public only after "Approve and publish" of a member.
for (const locale of locales) {
  test(`${locale}: a member approves an update, then each donor sees it`, async ({ page, browser }) => {
    const t = texts[locale].Update;
    const text = `Bella walked today (${randomUUID()}).`;
    const member = makeMember("selangor-stray-care");
    try {
      await logIn(page, member, locale);
      await page.goto(`/${locale}/campaigns/${campaign}/update?dashboard=own`);
      const main = page.getByRole("main");
      await expect(main.getByLabel(t.photoLabel)).toHaveCount(0);
      await main.getByLabel(t.textLabel).fill(text);
      await main.getByRole("button", { name: t.preview }).click();
      await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.previewTitle);
      expect(await donorSees(browser, locale)).not.toContain(text);
      await main.getByRole("button", { name: t.publish }).click();
      await expect(page).toHaveURL(`/${locale}/campaigns/${campaign}#updates`);
      await expect(main.locator(".campaign-update-text").first()).toHaveText(text);
      for (const other of locales) expect((await donorSees(browser, other))[0]).toBe(text);
      expect(updateEvents(text)).toEqual([["update.approve", "progress_update", member.email]]);
    } finally {
      deleteUpdates(text);
    }
  });
}
