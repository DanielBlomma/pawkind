import { expect, test, type Page } from "@playwright/test";

import { locales, photo, texts } from "./b12t";
import { saveSettings, settingModes } from "./pages";

/** The words of headings, labels and buttons in main that are wider than their element (#2248). */
const broken = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("main :is(h1, h2, h3, legend, label, dt, button, a)")].flatMap((element) => {
      const style = getComputedStyle(element);
      const words = (element.textContent ?? "").split(/\s+/).filter(Boolean);
      return words.filter((word) => {
        const probe = document.createElement("span");
        probe.textContent = word;
        Object.assign(probe.style, { font: style.font, whiteSpace: "nowrap", position: "absolute" });
        document.body.append(probe);
        const wide = probe.getBoundingClientRect().width > element.getBoundingClientRect().width + 0.5;
        probe.remove();
        return wide;
      });
    }),
  );

// B-12 K5 with Larger text: no word of a heading or a label breaks, from 320 to 400 CSS px.
for (const locale of locales) {
  for (const width of [320, 360, 390, 400]) {
    test(`${locale}: K5 Larger text keeps each word whole at ${width} CSS px`, async ({ page }) => {
      const t = texts[locale].NewCampaign;
      const main = page.getByRole("main");
      await saveSettings(page, settingModes[1].storage);
      await page.setViewportSize({ width, height: 700 });
      await page.goto(`/${locale}/shelters`);
      expect(await broken(page)).toEqual([]);
      await page.goto(`/${locale}/shelters/new`);
      await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
      await expect(main.getByRole("img")).toBeVisible();
      await main.getByRole("button", { name: t.continue }).click();
      await main.getByRole("button", { name: t.continue }).click();
      await expect(main.getByRole("alert")).toBeVisible();
      expect(await broken(page)).toEqual([]);
    });
  }
}
