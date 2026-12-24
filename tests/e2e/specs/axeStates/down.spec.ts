import { expect } from "@playwright/test";

import { downPort } from "../b20t/down";
import { prepare } from "../b16/prototypePages";
import { test } from "../consoleErrors";
import { messages } from "../locale/texts";
import { locales, saveSettings, settingModes } from "../pages";
import { expectNoSeriousIssueInEachTheme } from "./scan";
import type { Texts } from "./state";

// B-138: the error state of each page that reads the API, in the API down run (down.config.ts).
test.skip(!downPort, "Only for the API down run (down.config.ts).");
test.use({ document404: true });

/** The pages that read the API, and the error texts that each page shows when the API does not answer. */
const pages: [string, (t: Texts) => string[]][] = [
  ["", (t) => [t.Browse.loadError, t.DiscoverMap.error]],
  ["/shelters/demo", (t) => [t.Shelter.donationsError]],
  ["/sponsors", (t) => [t.Browse.loadError]],
  ["/sponsors/dashboard", (t) => [t.Browse.loadError]],
  ["/campaigns/milo-vaccines", (t) => [t.Campaign.loadErrorTitle]],
  ["/shelter/paws-haven-kl", (t) => [t.ShelterPage.loadErrorTitle, t.Browse.loadError]],
  ["/shelter/paws-haven-kl?edit=demo", (t) => [t.ShelterPage.loadErrorTitle, t.Browse.loadError]],
];

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const [path, errors] of pages) {
      test(`/${locale}${path} with the API down: no critical or serious axe issue (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await prepare(page);
        await page.goto(`/${locale}${path}`);
        for (const error of errors(messages[locale])) await expect(page.getByText(error).first()).toBeVisible();
        await page.waitForLoadState("networkidle");
        await expectNoSeriousIssueInEachTheme(page);
      });
    }
  }
}
