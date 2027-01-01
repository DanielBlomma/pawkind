import { expect } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { rows, test } from "../sponsors/steps";
import { group, openForm } from "./hint";
import { views, words } from "./words";

// B-246, criterion 1: the result agrees with the hint. The split is old behavior: these tests also pass before B-246.
const cases = [
  { count: 3, amount: "100", parts: ["RM 33.34", "RM 33.33", "RM 33.33"] },
  { count: 2, amount: "500", parts: ["RM 250", "RM 250"] },
];

for (const { locale, width } of views) {
  for (const { count, amount, parts } of cases) {
    test(`in ${locale} at ${width}, RM ${amount} over ${count} campaigns gives ${parts.join(", ")}`, async ({ page }) => {
      await openForm(page, locale, width);
      const boxes = group(page, locale).getByRole("checkbox");
      for (let i = 0; i < count; i++) await boxes.nth(i).check();
      await page.getByRole("textbox", { name: words[locale].amount }).fill(amount);
      await page.getByRole("button", { name: words[locale].next }).click();

      await expect(page.getByRole("heading", { level: 1 })).toHaveText(words[locale].review);
      const values = (await rows(page)).map(([, value]) => value);
      expect(values).toEqual([...parts, `RM ${amount}`]);
      expect((await rows(page)).at(-1)?.[0]).toBe(words[locale].total);
      for (const cell of await page.locator(".donate-summary > div > *").all()) await expectSeen(cell);
      if (process.env.BEVIS_DIR) await page.screenshot({ path: `${process.env.BEVIS_DIR}/k1-split${count}-${locale}-${width}.png`, fullPage: true });
    });
  }
}
