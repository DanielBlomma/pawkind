import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { expectLabel, expectNoScroll, picture, views } from "../look";
import { test } from "../member";

// B-237 criterion 2: the campaign page for a clear age, no age and an unclear age, for a cat and for a dog.
const shown = ["1 month", "2 years", "2 tahun", "", "2-3 years"];
for (const { width, locale } of views) {
  test(`/${locale} at ${width}: the campaign page has the label of the age`, async ({ page, ages }) => {
    await page.setViewportSize({ width, height: 900 });
    const campaigns = ages.campaigns.filter(({ age }) => shown.includes(age));
    expect(campaigns).toHaveLength(8);
    for (const { id, title, species, age, label } of campaigns) {
      const answer = await page.goto(`/${locale}/campaigns/${id}`);
      expect(answer?.status(), title).toBe(200);
      const heading = page.getByRole("heading", { level: 1, name: title, exact: true });
      await expectSeen(heading);
      await expectLabel(page.getByRole("main"), locale, label, title);
      await expectNoScroll(page);
      await picture(page, `k2-page-${locale}-${species}-${age.replaceAll(" ", "-") || "none"}-${width}`, heading);
    }
  });
}
