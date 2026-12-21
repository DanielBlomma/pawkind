import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales, saveSettings, settingModes } from "../pages";
import { headerParts } from "./headerParts";
import { mainPages } from "./mainPages";

type Part = Awaited<ReturnType<typeof headerParts>>[number];

/** Each two parts whose boxes share an area. */
function overlaps(parts: Part[]) {
  const shared = (a: Part["box"], b: Part["box"]) =>
    Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
  return parts.flatMap((a, index) => parts.slice(index + 1).filter((b) => shared(a.box, b.box)).map((b) => `${a.name} | ${b.name}`));
}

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
          const parts = await page.evaluate(headerParts);
          const where = `/${locale}${path}`;
          expect(parts.map((part) => part.name), where).toEqual(names);
          expect(parts.flatMap((part) => part.faults.map((fault) => `${part.name}: ${fault}`)), where).toEqual([]);
          expect(overlaps(parts), where).toEqual([]);
        }
      });
    }
  }
}
