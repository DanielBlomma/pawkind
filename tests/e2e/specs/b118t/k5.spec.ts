import { expect } from "@playwright/test";

import { decision } from "../b26/moderator";
import { locales, texts } from "../b19/login";
import { test } from "../consoleErrors";
import { axeAll, tabReaches, tabTo } from "./axe";
import { expectDemo, widths } from "./demo";
import { decideAll } from "./k3steps";
import { shot } from "./shots";

/** B-118 criterion 5: axe at 1280 and 390, and the keyboard reaches and uses each control. */
for (const locale of locales) {
  const t = texts[locale];
  for (const width of widths) {
    test(`k5 ${locale} ${width}: axe in each state, and Tab reaches each control`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/moderation/demo`);
      await expectDemo(page, locale);
      await axeAll(page, "start");
      expect(await tabReaches(page)).not.toContain(false);
      const review = decision(page, t.ModerationDemo.review.name, locale);
      await review.reject.click();
      await axeAll(page, "empty reason", review.item.getByRole("alert"));
      await decideAll(page, locale);
      await axeAll(page, "all decided");
    });

    test(`k5 ${locale} ${width}: only the keyboard opens the demo and decides`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/shelters`);
      await tabTo(page, t.ShelterStart.tryModerator);
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(`/${locale}/moderation/demo`);
      await expectDemo(page, locale);
      await tabTo(page, t.Moderation.approve);
      await shot(page, "k5", locale, false);
      await page.keyboard.press("Enter");
      const done = t.Moderation.done.shelter.approve.replace("<n>{name}</n>", t.ModerationDemo.newShelter);
      await expect(page.getByRole("main").getByRole("status")).toHaveText(done);
      await expect(page.locator("main li.moderation-item")).toHaveCount(2);
    });
  }
}
