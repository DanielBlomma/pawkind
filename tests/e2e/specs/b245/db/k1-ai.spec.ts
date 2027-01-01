import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { test } from "../../b180/db/member";
import { openWithReply } from "../../b180t/db/model";
import { editor } from "../../b180/editor";
import { panelOf } from "../../b180/suggestions";
import { expectInPlace, sizes, topOf } from "../place";
import { typesOn } from "../typesOn";

/** The AI draft of an approved shelter. The fields wait for it, so the link to the dashboard has the focus. */
for (const size of sizes) {
  for (const locale of locales) {
    test(`${locale} ${size.width}: K1 the AI draft arrives, and the element with the focus stays at its place`, async ({ page, member }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(size);
      await page.clock.install();
      const { t, main } = editor(page, locale);
      const { panel, texts } = panelOf(page, locale);
      const link = main.getByRole("link", { name: t.DraftEditor.backToDashboard });
      let before = 0;
      await openWithReply(page, locale, member, "warm", async () => {
        await expect(panel.getByText(t.TextSuggestions.waiting)).toBeVisible();
        await link.focus();
        before = await topOf(link);
        await expect(texts).toHaveCount(0);
      });
      await expect(texts).toHaveCount(1);
      await expect(panel.getByText(t.TextSuggestions.waiting)).toHaveCount(0);
      await expectInPlace(link, before);
      await typesOn(page, locale);
    });
  }
}
