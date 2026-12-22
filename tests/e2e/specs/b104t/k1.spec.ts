import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { focusState } from "./focusState";
import { modes, tabToFooterLink } from "./steps";

// B-104 criterion 1, keyboard only: Tab to a footer page link, then Enter. The keyboard focus is on the main landmark
// of the new page, and a part of it is visible inside the viewport (on 874700e the focus stayed on the footer link).
for (const width of [390, 1280]) {
  for (const mode of modes) {
    for (const locale of locales) {
      for (const from of ["/help", ""]) {
        for (const to of ["settings", "help"] as const) {
          test(`${width} x 900 (${mode[0]}): Enter on the footer link ${to} of /${locale}${from}`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            const tabs = await tabToFooterLink(page, `/${locale}${from}`, mode, messages(locale).Nav[to]);
            await page.keyboard.press("Enter");
            await expect(page).toHaveURL(`/${locale}/${to}`);
            await page.waitForTimeout(500);
            const state = await page.evaluate(focusState);
            console.log(`K1 ${width} ${mode[0]} /${locale}${from} -> ${to}: ${tabs} Tabs, ${JSON.stringify(state)}`);
            await expect(page.getByRole("main")).toBeFocused();
            expect(state).toMatchObject({ tag: "MAIN", id: "main-content", visible: true });
            expect(state.top).toBeGreaterThanOrEqual(0);
            expect(state.top).toBeLessThan(900);
            expect(state.area).toBeGreaterThan(0);
          });
        }
      }
    }
  }
}
