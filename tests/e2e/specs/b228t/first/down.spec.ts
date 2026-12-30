import { expect, type Page } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { progressText, type Locale } from "../../campaignText";
import { test } from "../api";
import { seeAll } from "../seen";
import { picture, timedVisit, views } from "../visit";

// B-228 criterion 1: the first visit after a pause goes to a campaign page or a shelter page.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
/** Longer than the two old limits of 5 s, one of the proxy and one of the page. */
const startMs = 12_000;
const milo = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };

/** The title and a value of the API: the amount of Milo, or the campaign of the shelter. */
const pages = [
  { path: "campaigns/milo-vaccines", title: milo, text: (locale: Locale) => progressText(locale, 120, 500) },
  { path: "shelter/paws-haven-kl", title: { en: "Paws Haven KL", ms: "Paws Haven KL" }, text: (locale: Locale) => milo[locale] },
];

for (const { locale, viewport } of [views[0], views[3]]) {
  for (const { path, title, text } of pages) {
    test(`/${locale}/${path} at ${viewport.width}: the first visit shows the page`, async ({ page, startApi }) => {
      await page.setViewportSize(viewport);
      const api = await startApi(() => "ok", startMs);
      const data = async (shown: Page) => {
        const main = shown.getByRole("main");
        await seeAll(main.getByRole("heading", { level: 1 }), 1);
        await expect(main.getByRole("heading", { level: 1 })).toContainText(title[locale]);
        await seeAll(main.getByText(text(locale)).first(), 1);
      };
      const waited = await timedVisit(page, `/${locale}/${path}`, () => data(page));
      await picture(page, `first-${path.split("/")[0]}`);
      expect(waited, "the visit waited for the start").toBeGreaterThanOrEqual(startMs);
      expect(api.log).toContain(`GET /${path.replace("shelter/", "shelter-pages/")} 200`);
    });
  }
}
