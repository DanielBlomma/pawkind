import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { tabTo } from "../donate/journey/steps";
import { focusOf } from "../theme/focus";
import { setTheme } from "../themes";

/** B-51: the new parts of each page, the local font and the footer links. */

test("/en loads the artifact fonts from the app: Inter for the text and Outfit for the headings", async ({ page, baseURL }) => {
  const fonts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fonts.push(new URL(request.url()).origin);
  });
  await page.goto("/en");
  await page.evaluate(() => document.fonts.ready);
  expect(fonts.length).toBeGreaterThan(0);
  expect([...new Set(fonts)]).toEqual([new URL(baseURL ?? "").origin]);
  expect(await page.evaluate(() => document.fonts.check("800 32px Outfit") && document.fonts.check("16px Inter"))).toBe(true);
  expect(await page.locator("main h1").evaluate((h1) => getComputedStyle(h1).fontFamily)).toMatch(/^Outfit/);
  expect(await page.locator("body").evaluate((body) => getComputedStyle(body).fontFamily)).toMatch(/^Inter/);
});

for (const theme of ["default", "high-contrast"]) {
  test(`/en/help: Tab reaches the footer links with a focus outline in theme ${theme}`, async ({ page }) => {
    await page.goto("/en/help");
    await setTheme(page, theme);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link")).toHaveText(["Help", "Settings", "Bahasa Melayu"]);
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
