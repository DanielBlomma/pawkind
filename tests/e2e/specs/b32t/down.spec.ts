import { expect } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { locales, logIn, texts } from "../b19/login";
import { downPort } from "../b20t/down";
import { provenancePath } from "../b32/provenance";
import { test } from "../consoleErrors";
import { big } from "./a11y";
import { forward, stop } from "./forward";
import { shoot } from "./shot";

// B-32 error case: API_URL of the web app is the closed port B20_API_DOWN_PORT. The history page of a logged-in
// member shows the error and Try again, and no history. Try again shows the history when the API answers again.
test.skip(!downPort, "Only for the API down run (B20_API_DOWN_PORT).");
test.describe.configure({ mode: "serial" });

for (const locale of locales) {
  test(`${locale}: the history page shows an error when the API does not answer`, async ({ page }) => {
    const p = texts[locale].Provenance;
    const main = page.getByRole("main");
    let server = await forward();
    try {
      await logIn(page, makeMember("selangor-stray-care"), locale);
    } finally {
      stop(server);
    }
    await page.goto(provenancePath(locale, "bella-leg-surgery"));
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(p.title);
    await expect(main.getByRole("status")).toHaveText(p.loadError);
    await expect(main.getByText(p.noAccess)).toHaveCount(0);
    const retry = main.getByRole("link", { name: texts[locale].Browse.tryAgain });
    await big(retry);
    await shoot(page, `e-down-${locale}`);
    server = await forward();
    try {
      await retry.click();
      await expect(main.getByRole("status")).toHaveCount(0);
      await expect(main.getByText(p.empty).or(main.locator("ol.provenance-list"))).toBeVisible();
    } finally {
      stop(server);
    }
  });
}
