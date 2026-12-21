import type { Page } from "@playwright/test";

import { type Locale, text } from "./data";
import { expectSummary, field } from "./steps";
import { expectInView, expectTarget, nav } from "./view";

/** The review page: the notice, the summary, the controls and the navigation are visible. */
export async function checkReview(page: Page, locale: Locale) {
  const t = text[locale];
  const main = page.getByRole("main");
  await field(page, locale).fill("25.50");
  await page.getByRole("button", { name: t.continue }).click();
  await expectSummary(page, locale, "25.50");
  await expectInView(page, [
    main.getByRole("status").filter({ hasText: t.noticeTitle }),
    ...(await main.locator("dl dt, dl dd").all()),
    page.getByRole("link", { name: t.back }),
    page.getByRole("button", { name: t.confirm }),
    ...(await nav(page)),
  ]);
  await expectTarget(page.getByRole("button", { name: t.confirm }));
}
