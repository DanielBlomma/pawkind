import { expect, test } from "@playwright/test";

import { dashboardCampaigns as demo } from "../../../apps/web/lib/shelterDashboard";
import { locales, noConsoleErrors, texts } from "./b12t";
import { fillSteps } from "./b12t-flow";

const stored = () => JSON.parse(localStorage.getItem("pawkind-demo") ?? "{}").campaigns?.length ?? 0;

// B-12: one Save makes one Draft, also after a double click or two fast Enter presses.
for (const locale of locales) {
  const t = texts[locale].NewCampaign;
  for (const how of ["double click", "two Enter presses"]) {
    test(`${locale}: a ${how} on Save makes one Draft`, async ({ page }) => {
      const done = noConsoleErrors(page);
      const main = page.getByRole("main");
      await fillSteps(page, locale);
      await main.getByRole("button", { name: t.continue }).click();
      const save = main.getByRole("button", { name: t.save });
      if (how === "double click") await save.dblclick();
      else {
        await save.focus();
        await Promise.all([page.keyboard.press("Enter"), page.keyboard.press("Enter")]);
      }
      await expect(page).toHaveURL(`/${locale}/shelters/demo`);
      await expect(main.locator("li").first()).toContainText("Luna");
      await expect(main.locator("li")).toHaveCount(demo.length + 1);
      expect(await page.evaluate(stored)).toBe(1);
      done();
    });
  }
}
