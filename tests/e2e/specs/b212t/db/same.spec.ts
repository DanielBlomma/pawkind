import { expect } from "@playwright/test";

import { deleteUpdates } from "../../b32/db";
import { expectSeen } from "../../b158t/seen";
import { logInDonor } from "../../donate/b119/account";
import { views } from "../lists";
import { donateTo } from "../steps";
import { test } from "../test";
import { addMalayUpdate, expectText } from "../text";

// B-212, old behaviour: the update keeps the lang of its own text, and the page shows no new words.
for (const { locale, width } of views) {
  test(`/${locale} at ${width}: a Malay update on an English campaign keeps its lang, and the words are the same`, async ({ page, made, donor }) => {
    const text = `Kucing ini sudah sihat ${Date.now()}.`;
    try {
      await addMalayUpdate(made, text);
      await page.setViewportSize({ width, height: 900 });
      await logInDonor(page, donor, locale);
      await donateTo(page, locale, [made.english]);
      await page.goto(`/${locale}/my-animals`);
      const update = page.locator(".campaign-update-text");
      await expect(update).toHaveText([text]);
      await expectSeen(update);
      expect(await update.getAttribute("lang")).toBe(locale === "en" ? "ms" : null);
      await expectText(page, locale, made.english.name[locale], text);
    } finally {
      deleteUpdates(text);
    }
  });
}
