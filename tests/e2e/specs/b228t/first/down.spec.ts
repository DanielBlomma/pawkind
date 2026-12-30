import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { downPort } from "../../b20t/down";
import { test } from "../api";
import { picture, timedVisit, views } from "../visit";

// B-228 criterion 1: the first visit after a pause goes to a campaign page or a shelter page.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
/** Longer than the two old limits of 5 s, one of the proxy and one of the page. */
const startMs = 12_000;
const milo = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };

for (const { locale, viewport } of [views[0], views[3]]) {
  for (const [path, title] of [["campaigns/milo-vaccines", milo[locale]], ["shelter/paws-haven-kl", "Paws Haven KL"]]) {
    test(`/${locale}/${path} at ${viewport.width}: the first visit shows the page`, async ({ page, startApi }) => {
      await page.setViewportSize(viewport);
      await startApi(() => "ok", startMs);
      const waited = await timedVisit(page, `/${locale}/${path}`);
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toContainText(title);
      await expectSeen(heading);
      expect(waited, "the visit waited for the start").toBeGreaterThanOrEqual(startMs);
      await picture(page, `first-${path.replace(/\W+/g, "-")}`);
    });
  }
}
