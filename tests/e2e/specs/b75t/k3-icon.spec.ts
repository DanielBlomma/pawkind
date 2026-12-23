import { expect } from "@playwright/test";

import { openEdit } from "../b75/edit";
import { test } from "../consoleErrors";

// B-75 criterion 3 and the TeamEdit mock (#2748): a team card with no photo shows the camera icon of "Upload a
// photo" in its circle. The svg clips its drawing to its content box (the box less the padding), so the content box
// of the icon must have a size, at 1280 and 390 CSS px.
for (const width of [1280, 390]) {
  test(`at ${width} CSS px the upload of a card with no photo shows its camera icon`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const edit = await openEdit(page, "/en/shelter/paws-haven-kl?edit=demo");
    await edit.add.click();
    const icons = page.locator(".team-card--edit .team-photo:not(:has(.shelter-photo-image)) .edit-photo svg");
    expect(await icons.count()).toBeGreaterThan(0);
    const sizes = await icons.evaluateAll((list) =>
      list.map((svg) => {
        const style = getComputedStyle(svg);
        const box = svg.getBoundingClientRect();
        const x = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
        const y = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        return Math.min(box.width - x, box.height - y);
      }),
    );
    for (const size of sizes) expect(size, "the size of the drawing of the icon in CSS px").toBeGreaterThanOrEqual(16);
  });
}
