import { expect } from "@playwright/test";

import { headerFaults } from "../b98/headerFaults";
import { headerParts } from "../b98/headerParts";
import { mainPages } from "../b98/mainPages";
import { smallTargets } from "../b51t/targets";
import { sharedTargets } from "../b92/sharedTargets";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales, saveSettings } from "../pages";
import { shellModes } from "./shellModes";
import { slashPart } from "./slash";

// B-98 criteria 1, 3 and 7: the full header with the "/" between EN and BM, no cut and no overlap, and 44 px header
// and footer targets that do not overlap, on each main page, also with Larger text in the row layout.
for (const width of [1280, 390, 320]) {
  for (const mode of shellModes) {
    for (const locale of locales) {
      test(`at ${width} CSS px (${mode.name}), the shell of each main page in ${locale} is full`, async ({ page }) => {
        const { Nav, Header } = messages(locale);
        const names = ["paw", "PawKind", Nav.discover, Nav.shelters, Nav.sponsors, Nav.how, "EN", "/", "BM", Header.donate];
        await saveSettings(page, mode.storage);
        await page.setViewportSize({ width, height: 900 });
        for (const path of mainPages) {
          await page.goto(`/${locale}${path}`);
          await page.evaluate(() => document.fonts.ready);
          const header = await page.evaluate(headerParts);
          header.parts.splice(7, 0, await page.evaluate(slashPart));
          const where = `/${locale}${path}`;
          expect(header.parts.map((part) => part.name), where).toEqual(names);
          expect(headerFaults(header), where).toEqual([]);
          expect(await page.evaluate(smallTargets), where).toEqual([]);
          expect(await page.evaluate(sharedTargets), where).toEqual([]);
        }
      });
    }
  }
}
