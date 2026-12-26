import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, pdf, photo, texts } from "./b12t";
import { choose, tabTo } from "./b12t-keys";

// B-12 K5: each control of the 3 steps works with the keyboard only, from the dashboard to the saved Draft.
for (const locale of locales) {
  test(`${locale}: K5 the keyboard alone makes a Draft`, async ({ page }) => {
    const done = noConsoleErrors(page);
    const t = texts[locale].NewCampaign;
    const main = page.getByRole("main");
    const key = (name: string) => page.keyboard.press(name);
    await page.goto(`/${locale}/shelters/demo`);
    await tabTo(page, main.getByRole("link", { name: t.title }));
    await key("Enter");
    await choose(page, main.getByLabel(t.photoLabel), await photo(page));
    await tabTo(page, main.getByRole("button", { name: t.continue }));
    await key("Enter");
    await tabTo(page, main.getByLabel(t.animalNameLabel));
    await page.keyboard.type("Luna");
    await tabTo(page, main.getByLabel(t.species.cat));
    await key("ArrowDown");
    await expect(main.getByLabel(t.species.dog)).toBeChecked();
    for (const label of [t.ageLabel, t.careNeedLabel, t.targetLabel]) {
      await tabTo(page, main.getByLabel(label));
      await page.keyboard.type("500");
    }
    await choose(page, main.getByLabel(t.evidenceLabel), pdf);
    await tabTo(page, main.getByRole("button", { name: t.continue }));
    await key("Enter");
    await tabTo(page, main.getByRole("button", { name: t.back }));
    await key("Enter");
    await tabTo(page, main.getByRole("button", { name: t.continue }));
    await key("Enter");
    await tabTo(page, main.getByRole("link", { name: t.cancel }));
    await key("Enter");
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expect(main.locator("li").first()).toContainText(`Luna · ${t.species.dog}`);
    done();
  });
}
