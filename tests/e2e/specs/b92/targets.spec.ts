import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";

/** In the browser: each two header or footer links whose boxes share an area. */
function sharedTargets() {
  const boxes = [...document.querySelectorAll("header a, footer a")].map((link) => ({
    name: link.textContent,
    box: link.getBoundingClientRect(),
  }));
  const shared = (a: (typeof boxes)[number], b: (typeof boxes)[number]) =>
    Math.min(a.box.right, b.box.right) > Math.max(a.box.left, b.box.left) &&
    Math.min(a.box.bottom, b.box.bottom) > Math.max(a.box.top, b.box.top);
  return boxes.flatMap((a, index) => boxes.slice(index + 1).filter((b) => shared(a, b)).map((b) => `${a.name} | ${b.name}`));
}

// B-92 T2: the 44 px targets of the header and the footer links never share an area, also when the links wrap
// (320 CSS px with Larger text). A shared area sends a click to the wrong link.
for (const mode of settingModes) {
  for (const locale of ["en", "ms"]) {
    test(`/${locale}/settings at 320 CSS px (${mode.name}): no two shell targets overlap`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await page.setViewportSize({ width: 320, height: 900 });
      await page.goto(`/${locale}/settings`);
      expect(await page.evaluate(sharedTargets)).toEqual([]);
    });
  }
}
