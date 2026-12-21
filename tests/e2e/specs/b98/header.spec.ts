import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales, saveSettings, settingModes } from "../pages";
import { headerFaults } from "./headerFaults";
import { headerParts } from "./headerParts";
import { mainPages } from "./mainPages";

// B-98 criteria 1 and 7: on each main page, the header shows the paw, PawKind, the four links, EN / BM and the Donate
// pill. Nothing overlaps or is cut, also with Larger text and Simplified view (all settings on).
for (const width of [1280, 390]) {
  for (const mode of settingModes) {
    for (const locale of locales) {
      test(`at ${width} CSS px (${mode.name}), each main page in ${locale} shows the full header`, async ({ page }) => {
        const { Nav, Header } = messages(locale);
        const names = ["paw", "PawKind", Nav.discover, Nav.shelters, Nav.sponsors, Nav.how, "EN", "BM", Header.donate];
        await saveSettings(page, mode.storage);
        await page.setViewportSize({ width, height: 900 });
        for (const path of mainPages) {
          await page.goto(`/${locale}${path}`);
          await page.evaluate(() => document.fonts.ready);
          const header = await page.evaluate(headerParts);
          expect(header.parts.map((part) => part.name), `/${locale}${path}`).toEqual(names);
          expect(headerFaults(header), `/${locale}${path}`).toEqual([]);
        }
      });
    }
  }
}
