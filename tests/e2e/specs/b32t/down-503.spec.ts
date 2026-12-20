import { expect } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { locales, logIn, texts } from "../b19/login";
import { downPort } from "../b20t/down";
import { provenancePath } from "../b32/provenance";
import { test } from "../consoleErrors";
import { forward, stop } from "./forward";

// B-32 error case: the login answers, but the history endpoint gives 503. The page shows the error, not the history
// and not the no-access message. Run with B20_API_DOWN_PORT (API_URL of the web app) and --workers=1.
test.skip(!downPort, "Only for the API down run (B20_API_DOWN_PORT).");
test.describe.configure({ mode: "serial" });

for (const locale of locales) {
  test(`${locale}: a 503 of the history endpoint shows the error`, async ({ page }) => {
    const p = texts[locale].Provenance;
    const main = page.getByRole("main");
    const server = await forward(/\/provenance$/);
    try {
      await logIn(page, makeMember("selangor-stray-care"), locale);
      await page.goto(provenancePath(locale, "bella-leg-surgery"));
      await expect(main.getByRole("status")).toHaveText(p.loadError);
      await expect(main.getByText(p.noAccess)).toHaveCount(0);
      await expect(main.locator("ol.provenance-list")).toHaveCount(0);
      await expect(main.getByRole("link", { name: texts[locale].Browse.tryAgain })).toBeVisible();
      await expect(main.getByRole("link", { name: p.backToDashboard })).toBeVisible();
    } finally {
      stop(server);
    }
  });
}
