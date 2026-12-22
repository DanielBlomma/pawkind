import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { test } from "../consoleErrors";
import { expectDemo, widths } from "./demo";
import { shot, sideScroll } from "./shots";

/** B-118 criterion 1: "Try as the moderator" on For shelters opens the demo queue with no login, in en and ms. */
for (const locale of locales) {
  for (const width of widths) {
    test(`k1 ${locale} ${width}: the link opens the demo queue with no login`, async ({ page }) => {
      const t = texts[locale];
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/shelters`);
      const link = page.getByRole("main").getByRole("link", { name: t.ShelterStart.tryModerator, exact: true });
      await expect(link).toBeVisible();
      await shot(page, "k1-shelters", locale);
      await link.click();
      await expect(page).toHaveURL(`/${locale}/moderation/demo`);
      await expectDemo(page, locale);
      expect(await sideScroll(page)).toBe(false);
      await shot(page, "k1", locale);
      // No login: the demo gives no session cookie, and the real queue still asks for the login.
      const cookies = (await page.context().cookies()).map((cookie) => cookie.name);
      expect(cookies.filter((name) => name !== "NEXT_LOCALE")).toEqual([]);
      await page.goto(`/${locale}/moderation`);
      await expect(page.getByRole("main").getByText(t.Moderation.loginNeeded)).toBeVisible();
      await expect(page.locator("main li, main textarea, main button")).toHaveCount(0);
    });
  }

  test(`k1 ${locale}: the demo URL opens directly, without the link`, async ({ page }) => {
    await page.goto(`/${locale}/moderation/demo`);
    await expectDemo(page, locale);
  });
}
