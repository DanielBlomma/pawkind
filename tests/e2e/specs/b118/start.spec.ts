import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { axeInEachTheme } from "../b62/axe";
import { test } from "../consoleErrors";
import { demoTexts, expectFourItems, tabReaches } from "./demo";

/** B-118 criteria 1, 2 and 5: the link on For shelters, the Demo label and the four items, axe and the keyboard. */
for (const locale of locales) {
  const { m, d } = demoTexts(locale);
  const t = texts[locale];

  test(`${locale}: Try as the moderator opens the demo queue without login, with the Demo label and four items`, async ({
    page,
  }) => {
    const main = page.getByRole("main");
    await page.goto(`/${locale}/shelters`);
    await main.getByRole("link", { name: t.ShelterStart.tryModerator }).click();
    await expect(page).toHaveURL(`/${locale}/moderation/demo`);
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(m.title);
    await expect(main.locator(".demo-label")).toHaveText(t.Shelter.demoLabel);
    await expect(main.getByText(d.intro)).toBeVisible();
    await expectFourItems(page, locale);
    await expect(main.locator(".moderation-type")).toHaveText([m.type.shelter, m.type.campaign, m.type.reported]);
    await expect(main.getByRole("link")).toHaveCount(0);

    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await axeInEachTheme(page);
      expect(await tabReaches(page), `${width}`).not.toContain(false);
    }
  });
}
