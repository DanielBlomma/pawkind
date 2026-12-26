import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, stepText, texts } from "./b12t";
import { fillSteps } from "./b12t-flow";
import { proof } from "./b12t-proof";

// B-12 K3 (#2302).
const fill = (text: string) => new RegExp(text.replace("{min}", "RM\\s50").replace("{max}", "RM\\s50,000").replace(/\./g, "\\."));

for (const locale of locales) {
  test(`${locale}: K3 only RM 50 to RM 50,000 is a correct target`, async ({ page }) => {
    const done = noConsoleErrors(page);
    const t = texts[locale].NewCampaign;
    const main = page.getByRole("main");
    const target = main.getByLabel(t.targetLabel);
    const h1 = main.getByRole("heading", { level: 1 });
    const next = () => main.getByRole("button", { name: t.continue }).click();
    await fillSteps(page, locale);
    for (const [value, error] of [["49.99", t.errors.target.min], ["50,000.01", t.errors.target.max]]) {
      await target.fill(value);
      await next();
      await expect(main.locator(".new-campaign-summary")).toBeFocused();
      await expect(main.getByRole("alert").getByRole("link")).toHaveText([fill(error)]);
      await expect(target).toHaveAccessibleDescription(fill(error));
      await expect(target).toHaveAttribute("aria-invalid", "true");
      await proof(page, `k3-${locale}-${value}`);
    }
    for (const [value, shown] of [["50", "RM 50"], ["50,000", "RM 50,000"]]) {
      await target.fill(value);
      await next();
      await expect(h1).toContainText(stepText(locale, 3));
      await expect(main.locator("#nc-need-sources dd").first()).toHaveText(shown);
      await proof(page, `k3-${locale}-${value}`);
      await main.getByRole("button", { name: t.back }).click();
    }
    done();
  });
}
