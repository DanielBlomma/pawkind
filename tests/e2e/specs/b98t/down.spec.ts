import { expect } from "@playwright/test";

import { downPort } from "../b20t/down";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { colours, expectedColours } from "./colours";
import { picture } from "./picture";

// B-98 error case: the API does not answer (API_URL of the web app is the closed port B20_API_DOWN_PORT). Discover
// shows the clear error with the full shell, the saved theme stays after a reload, and the Help link works.
test.skip(!downPort, "Only for the API down run.");
test.use({ viewport: { width: 390, height: 844 } });

for (const locale of locales) {
  test(`at 390 CSS px in ${locale}, Discover shows the API error with the saved theme and a working shell`, async ({ page }) => {
    const { Browse, Header, Nav } = messages(locale);
    await page.goto(`/${locale}/settings`);
    await page.waitForLoadState("networkidle");
    await page.getByRole("main").getByRole("combobox", { name: Header.theme }).selectOption(Header.themeHighContrast);
    await page.goto(`/${locale}`);
    await page.reload();
    await expect(page.locator(".browse-count").first()).toHaveText(Browse.loadError);
    expect(await colours(page)).toEqual(expectedColours("high-contrast"));
    await picture(page, `error-${locale}-390`);
    await page.getByRole("contentinfo").getByRole("link", { name: Nav.help, exact: true }).click();
    await expect(page).toHaveURL(`/${locale}/help`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}
