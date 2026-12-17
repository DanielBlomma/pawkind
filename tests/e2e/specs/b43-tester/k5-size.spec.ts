import { expect, test } from "@playwright/test";

import { saveSettings, settingModes } from "../pages";
import { box, locales, messages, openReceipt, shots } from "./share";
import { blockClipboard, stubShare } from "./stub";

// Share, Copy link and the three links: 44x44 CSS px or more, visible, and no horizontal scroll.
for (const mode of settingModes) {
  for (const width of [320, 390, 1280]) {
    for (const l of locales) {
      test(`B-43 K5 /${l} ${width} CSS px, ${mode.name}: touch targets of 44x44 CSS px`, async ({ page, context }) => {
        await saveSettings(page, mode.storage);
        await page.setViewportSize({ width, height: 800 });
        await blockClipboard(page);
        await openReceipt(page, l);
        const t = messages[l];
        await box(page).getByRole("button").click();
        await expect(box(page).getByRole("status")).toContainText(t.copyByHand);
        const native = await context.newPage();
        await native.setViewportSize({ width, height: 800 });
        await saveSettings(native, mode.storage);
        await stubShare(native);
        await openReceipt(native, l);
        const controls = [box(native).getByRole("button", { name: t.share }), box(page).getByRole("button", { name: t.copyLink })];
        for (const name of [t.shareOnWhatsApp, t.shareOnFacebook, t.shareOnX]) controls.push(box(page).getByRole("link", { name }));
        for (const c of controls) {
          await c.scrollIntoViewIfNeeded();
          await expect(c).toBeInViewport({ ratio: 1 });
          const r = (await c.boundingBox())!;
          expect([r.width >= 44, r.height >= 44], `${c} ${r.width}x${r.height}`).toEqual([true, true]);
        }
        for (const p of [page, native]) expect(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        if (width === 390 && l === "ms" && mode.name !== "standard") await shots(page, "k5");
      });
    }
  }
}
