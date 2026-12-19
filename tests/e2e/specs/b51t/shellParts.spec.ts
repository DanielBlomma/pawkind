import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { tabTo } from "../donate/journey/steps";
import { focusOf } from "../theme/focus";

/** B-51: the new parts of each page, the local font and the footer links. */

test("/en loads the font Plus Jakarta Sans from the app, and the headings use it", async ({ page, baseURL }) => {
  const fonts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fonts.push(request.url());
  });
  await page.goto("/en");
  await page.evaluate(() => document.fonts.ready);
  expect(fonts).toEqual([`${new URL(baseURL ?? "").origin}/fonts/plus-jakarta-sans.woff2`]);
  expect(await page.evaluate(() => document.fonts.check('800 32px "Plus Jakarta Sans"'))).toBe(true);
  expect(await page.locator("main h1").evaluate((h1) => getComputedStyle(h1).fontFamily)).toContain("Plus Jakarta Sans");
});

for (const theme of ["default", "high-contrast"]) {
  test(`/en/help: Tab reaches the footer links with a focus outline in theme ${theme}`, async ({ page }) => {
    await page.goto("/en/help");
    await page.getByRole("banner").getByRole("combobox").selectOption(theme);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link")).toHaveText(["Help", "Settings"]);
    await tabTo(page, footer.getByRole("link", { name: "Help" }));
    for (const name of ["Help", "Settings"]) {
      await expect(footer.getByRole("link", { name })).toBeFocused();
      const focus = await focusOf(page);
      expect(focus?.style).not.toBe("none");
      expect(focus?.width).toBeGreaterThanOrEqual(2);
      await page.keyboard.press("Tab");
    }
  });
}
