import { expect, type Page } from "@playwright/test";

import { amountStep, type Locale, text } from "./data";
import { field, mainAlert, typeOther } from "./steps";
import { expectInView, expectTarget, nav } from "./view";

/** The amount step with an error: the notice, the error, the controls and the navigation are visible, and the targets are large. */
export async function checkAmountStep(page: Page, locale: Locale) {
  const t = text[locale];
  await page.goto(amountStep(locale));
  await typeOther(page, locale, "abc");
  await expect(mainAlert(page)).toHaveText(t.format);
  const main = page.getByRole("main");
  const notice = main.getByRole("status").filter({ hasText: t.noticeTitle });
  const choices = main.locator("label").filter({ has: page.getByRole("radio") });
  await expect(choices).toHaveCount(4);
  await expectInView(page, [
    notice.getByText(t.noticeTitle, { exact: true }),
    notice.getByText(t.noticeText, { exact: true }),
    mainAlert(page),
    ...(await choices.all()),
    field(page, locale),
    main.getByText(t.hint, { exact: true }),
    page.getByRole("button", { name: t.continue }),
    ...(await nav(page)),
  ]);
  for (const target of [...(await choices.all()), field(page, locale), page.getByRole("button", { name: t.continue })]) await expectTarget(target);
}
