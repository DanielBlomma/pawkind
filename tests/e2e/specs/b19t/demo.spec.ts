import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { checkPage, picture, tabTo, widths } from "./steps";

/** B-19 K4: the demo dashboard still opens without login, with the keyboard only. */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: For shelters, then Try the demo shelter with the keyboard`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${locale}/shelters`);
    await checkPage(page);
    await tabTo(page, main.getByRole("link", { name: t.ShelterStart.tryDemo }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Shelter.title);
    await expect(main.getByText(t.Shelter.noLogin)).toBeVisible();
    await expect(main.locator("li table").first()).toBeVisible();
    await expect(main.getByRole("button", { name: t.Shelter.logOut })).toHaveCount(0);
    expect((await page.context().cookies()).map((cookie) => cookie.name)).not.toContain("pawkind_session");
    if (locale === "en") await picture(page, `k4-demo-${width}`);
  });
}
