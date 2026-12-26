import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { pictures } from "../../b22t/picture";
import { test } from "../member";
import { stepPaths } from "../stepPaths";

// B-194 criterion 4: the API gives no public campaign for these ids, so each step is a real 404 in the page language.
test.use({ document404: true });

for (const locale of ["en", "ms"] as const) {
  for (const status of ["draft", "in review", "rejected"] as const) {
    test(`/${locale}: the steps of a campaign that is ${status} give 404`, async ({ page, member }) => {
      const t = texts[locale].Campaign;
      for (const step of stepPaths) {
        const answer = await page.goto(`/${locale}/campaigns/${member.notPublic[status]}${step}`);
        expect(answer?.status(), step).toBe(404);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.notFoundTitle);
      }
      if (locale === "en" && status === "draft") await pictures(page, "k4");
    });
  }
}
