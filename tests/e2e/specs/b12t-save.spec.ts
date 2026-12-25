import { expect, test } from "@playwright/test";

import { dashboardCampaigns as demo } from "../../../apps/web/lib/shelterDashboard";
import { locales, noConsoleErrors, texts } from "./b12t";
import { fillSteps } from "./b12t-flow";
import { leaveSaved } from "./b180/saved";

const stored = () => JSON.parse(localStorage.getItem("pawkind-demo") ?? "{}").campaigns?.length ?? 0;

// B-12: step 3 makes one Draft (B-180), also after a double click or two fast Enter presses on Continue.
for (const locale of locales) {
  const t = texts[locale].NewCampaign;
  for (const how of ["double click", "two Enter presses"]) {
    test(`${locale}: a ${how} on Continue makes one Draft`, async ({ page }) => {
      const done = noConsoleErrors(page);
      const main = page.getByRole("main");
      await fillSteps(page, locale);
      const next = main.getByRole("button", { name: t.continue });
      if (how === "double click") await next.dblclick();
      else {
        await next.focus();
        await Promise.all([page.keyboard.press("Enter"), page.keyboard.press("Enter")]);
      }
      await leaveSaved(page, locale);
      await expect(page).toHaveURL(`/${locale}/shelters/demo`);
      await expect(main.locator("li").first()).toContainText("Luna");
      await expect(main.locator("li")).toHaveCount(demo.length + 1);
      expect(await page.evaluate(stored)).toBe(1);
      done();
    });
  }
}
