import { expect, test, type Page } from "@playwright/test";

import { locales, noConsoleErrors, photo, texts } from "./b12t";
import { saveSettings, settingModes } from "./pages";

/** The words in main that are wider than their element (#2248). */
const broken = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const probe = document.createElement("span");
    Object.assign(probe.style, { whiteSpace: "nowrap", position: "absolute" });
    document.body.append(probe);
    for (const element of document.querySelectorAll("main :is(h1, h2, h3, legend, label, dt, button, a)")) {
      probe.style.font = getComputedStyle(element).font;
      for (const word of (element.textContent ?? "").split(/\s+/).filter(Boolean)) {
        probe.textContent = word;
        if (probe.getBoundingClientRect().width > element.getBoundingClientRect().width + 0.5) found.push(word);
      }
    }
    probe.remove();
    return found;
  });

// B-12 K5 with Larger text: no word breaks, from 320 to 400 CSS px.
for (const locale of locales) {
  for (const width of [320, 360, 390, 400]) {
    test(`${locale}: K5 Larger text keeps each word whole at ${width} CSS px`, async ({ page }) => {
      const done = noConsoleErrors(page);
      const t = texts[locale].NewCampaign;
      const main = page.getByRole("main");
      await saveSettings(page, settingModes[1].storage);
      await page.setViewportSize({ width, height: 700 });
      await page.goto(`/${locale}/shelters/demo`);
      expect(await broken(page)).toEqual([]);
      await page.goto(`/${locale}/shelters/new`);
      await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
      await expect(main.getByRole("img")).toBeVisible();
      await main.getByRole("button", { name: t.continue }).click();
      await main.getByRole("button", { name: t.continue }).click();
      await expect(main.getByRole("alert")).toBeVisible();
      expect(await broken(page)).toEqual([]);
      done();
    });
  }
}
