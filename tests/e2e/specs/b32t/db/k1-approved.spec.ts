import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { locales, logIn, texts } from "../../b19/login";
import { deleteUpdates } from "../../b32/db";
import { campaign } from "../../b32/donor";
import { test } from "../../consoleErrors";
import { updatesWith } from "../records";
import { shoot } from "../shot";
import { donorSees, watchedPage } from "../watched";

// B-32 criterion 1: a preview is not public. After the approval, each donor sees it.
for (const locale of locales) {
  test(`${locale}: the donor sees an update only after the approval`, async ({ page, browser }) => {
    const t = texts[locale].Update;
    const text = `Bella can walk again (${randomUUID().slice(0, 8)}).`;
    try {
      await logIn(page, makeMember("selangor-stray-care"), locale);
      await page.goto(`/${locale}/campaigns/${campaign}/update?dashboard=own`);
      const main = page.getByRole("main");
      await main.getByLabel(t.textLabel).fill(text);
      await main.getByRole("button", { name: t.preview }).click();
      await expect(main.getByRole("button", { name: t.publish })).toBeEnabled();
      expect(updatesWith(text)).toBe(0);
      for (const other of locales) expect(await donorSees(browser, other)).not.toContain(text);
      await main.getByRole("button", { name: t.publish }).click();
      await expect(page).toHaveURL(`/${locale}/campaigns/${campaign}#updates`);
      expect(updatesWith(text)).toBe(1);
      for (const other of locales) expect((await donorSees(browser, other))[0]).toBe(text);
      const { page: donor, noErrors } = await watchedPage(browser);
      await donor.goto(`/${locale}/campaigns/${campaign}#updates`);
      const first = donor.locator(".campaign-updates .campaign-update-text").first();
      await expect(first).toHaveText(text);
      await shoot(donor, `k1-${locale}`);
      noErrors();
    } finally {
      deleteUpdates(text);
    }
  });
}
