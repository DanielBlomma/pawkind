import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { blockClipboard, openReceipt, shareBox, stubShare } from "./share";
import { locales, text } from "./texts";

// K5: the share controls are 44x44 CSS px or more, and the page has no horizontal scroll.
for (const width of [320, 390]) {
  for (const locale of locales) {
    test(`K5 /${locale} at ${width} CSS px, with and without the Web Share API`, async ({ page, browser }) => {
      await page.setViewportSize({ width, height: 800 });
      await blockClipboard(page);
      await openReceipt(page, locale);
      const t = text[locale];
      await shareBox(page).getByRole("button", { name: t.copy }).click();
      await expect(shareBox(page).getByRole("status")).toContainText(t.byHand);
      const controls = [shareBox(page).getByRole("button", { name: t.copy }), ...t.links.map((name) => shareBox(page).getByRole("link", { name }))];

      const nativePage = await browser.newPage({ viewport: { width, height: 800 } });
      await stubShare(nativePage);
      await openReceipt(nativePage, locale);
      controls.push(shareBox(nativePage).getByRole("button", { name: t.share }));

      for (const control of controls) {
        const box = await control.boundingBox();
        expect(box?.width, `${control}`).toBeGreaterThanOrEqual(44);
        expect(box?.height, `${control}`).toBeGreaterThanOrEqual(44);
      }
      for (const p of [page, nativePage]) {
        expect(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      }
      await nativePage.close();
    });
  }
}
