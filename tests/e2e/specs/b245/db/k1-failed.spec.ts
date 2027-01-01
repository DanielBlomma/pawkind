import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { saveDraft } from "../../b28/steps";
import { holdJobs, release } from "../../b28t/hold";
import { test as base } from "../../b180/db/member";
import { editor } from "../../b180/editor";
import { panelOf } from "../../b180/suggestions";
import { expectInPlace, sizes, topOf } from "../place";

// The browser logs each request that gets the error of the test.
const test = base.extend({ errors: ({}, use) => use(() => []) });

for (const size of sizes) {
  for (const locale of locales) {
    test(`${locale} ${size.width}: K1 the AI draft fails, and the element with the focus stays at its place`, async ({ page, member }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(size);
      const { t, main } = editor(page, locale);
      const { panel, texts } = panelOf(page, locale);
      const link = main.getByRole("link", { name: t.DraftEditor.backToDashboard });
      await member.open(locale);
      const kind = holdJobs(member.email);
      try {
        await saveDraft(page, locale);
        await expect(panel.getByText(t.TextSuggestions.waiting)).toBeVisible();
        await link.focus();
        const before = await topOf(link);
        await expect(texts).toHaveCount(0);
        await page.route("**/shelters/drafts/**", (route) => (route.request().method() === "POST" ? route.fulfill({ status: 500 }) : route.continue()));
        await expect(panel.getByText(t.TextSuggestions.failed)).toBeVisible({ timeout: 15_000 });
        await expect(texts).toHaveCount(1);
        await expectInPlace(link, before);
      } finally {
        release(kind);
      }
    });
  }
}
