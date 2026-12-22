import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { alpha, focusState } from "./focusState";
import { modes, tabToFooterLink } from "./steps";

// B-104 criterion 2, keyboard only: after Enter on the footer link Settings, Tab reaches the Theme select before a
// footer element, with a visible outline (on 874700e, Tab went to the footer).
for (const width of [390, 1280]) {
  for (const mode of modes) {
    for (const locale of locales) {
      for (const from of ["/help", ""]) {
        test(`${width} x 900 (${mode[0]}): Tab after Settings on /${locale}${from}`, async ({ page }) => {
          await page.setViewportSize({ width, height: 900 });
          const { Nav, Header } = messages(locale);
          await tabToFooterLink(page, `/${locale}${from}`, mode, Nav.settings);
          await page.keyboard.press("Enter");
          await expect(page).toHaveURL(`/${locale}/settings`);
          await page.waitForTimeout(500);
          let state;
          let tabs = 0;
          do {
            await page.keyboard.press("Tab");
            state = await page.evaluate(focusState);
          } while (++tabs < 40 && state.tag !== "SELECT" && !state.footer);
          console.log(`K2 ${width} ${mode[0]} /${locale}${from}: ${tabs} Tabs, ${JSON.stringify(state)}`);
          const theme = page.getByRole("combobox", { name: Header.theme });
          await expect(theme).toBeFocused();
          await expect(theme).toBeInViewport({ ratio: 1 });
          expect(state).toMatchObject({ footer: false, visible: true, focusVisible: true });
          const [style, outlineWidth, color] = state.outline;
          expect(style).not.toBe("none");
          expect(parseFloat(outlineWidth)).toBeGreaterThan(0);
          expect(alpha(color)).toBeGreaterThan(0);
        });
      }
    }
  }
}
