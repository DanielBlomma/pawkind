import { expect } from "@playwright/test";

import { mainPages } from "../b98/mainPages";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { focusState, openFromFooter } from "./footerFocus";

test.use({ viewport: { width: 390, height: 900 } });

// B-102 T5 criterion 1: at 390 x 900 CSS px, Enter on a footer page link opens the page at scrollY 0 with the focus
// on the main landmark, inside the viewport. On 874700e the focus stayed on the footer link, below the viewport.
// mainPages has /help and /settings, so the link to the current page is in the test too.
for (const locale of locales) {
  for (const from of mainPages) {
    for (const to of ["help", "settings"] as const) {
      test(`at 390, Enter on the footer link to ${to} on /${locale}${from} focuses the page start`, async ({ page }) => {
        await openFromFooter(page, `/${locale}${from}`, messages(locale).Nav[to]);
        await expect(page).toHaveURL(`/${locale}/${to}`);
        await expect(page.getByRole("main")).toBeFocused();
        await page.waitForTimeout(500);
        const { y, tag, top, height } = await page.evaluate(focusState);
        expect({ y, tag }).toEqual({ y: 0, tag: "MAIN" });
        expect(top).toBeGreaterThanOrEqual(0);
        expect(top).toBeLessThan(height);
      });
    }
  }

  // B-102 T5 criterion 2: from that focus, the next Tab goes to the Theme select, before the footer links.
  test(`in ${locale}, Tab after the footer link to Settings goes to the Theme select`, async ({ page }) => {
    const { Header, Nav } = messages(locale);
    await openFromFooter(page, `/${locale}/help`, Nav.settings);
    await expect(page.getByRole("main")).toBeFocused();
    await page.keyboard.press("Tab");
    const theme = page.getByRole("combobox", { name: Header.theme });
    await expect(theme).toBeFocused();
    await expect(theme).toBeInViewport({ ratio: 1 });
  });
}
