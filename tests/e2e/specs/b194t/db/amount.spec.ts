import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { test } from "../../b194/member";
import { typeAmount } from "../pay";
import { expectDonatePage, heading, main, type Shown } from "../steps";

// B-194: the review of a member campaign with a wrong amount opens the amount step of the same campaign.
const wrong = ["", "?amount=", "?amount=4.99", "?amount=10000.01", "?amount=-20", "?amount=twenty", "?amount=20&amount=50"];
for (const locale of locales) {
  test(`/${locale}: the review takes only one amount from RM 5 to RM 10,000`, async ({ page, member }) => {
    const { id, title, animal } = locale === "ms" ? member.translated : member.campaign;
    const shown: Shown = { id, title, animal: animal.name, shelter: member.shelter };
    const donate = `/${locale}/campaigns/${id}/donate`;
    for (const query of wrong) {
      await page.goto(`${donate}/review${query}`);
      await expectDonatePage(page, locale, shown);
      await expect(main(page).getByRole("radio", { checked: true }), query).toHaveCount(0);
    }
    for (const amount of ["5", "10000"]) {
      await page.goto(`${donate}/review?amount=${amount}`);
      await expect(heading(page), amount).toHaveText(texts[locale].Donate.reviewTitle);
    }
    for (const [amount, error] of [["4.99", /RM\s5 .*RM\s10,000/], ["10,000.01", /RM\s5 .*RM\s10,000/]] as const) {
      await page.goto(donate);
      await typeAmount(page, locale, amount);
      await expect(main(page).getByRole("alert")).toHaveText(error);
      await expect(page).toHaveURL(donate);
    }
  });
}
