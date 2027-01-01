import { expect } from "@playwright/test";

import { panelOf, stories } from "../b180/suggestions";
import { toEnd } from "../b245/place";
import { test } from "../consoleErrors";
import { cases, openEditor, own, retype } from "./own";
import { expectOnlyWheel, turn } from "./wheel";

/** K1: at the page end, a suggestion goes away while the shelter types in the story and turns the wheel. The page gets shorter. */
for (const at of cases.filter(({ size }) => size.width === 1280)) {
  test(`K1 ${at.name}: only the wheel moves the page when a suggestion goes away at the page end`, async ({ page }) => {
    const { locale } = at;
    const { field } = await openEditor(page, { ...at, size: { width: 1280, height: 1700 } });
    const { texts } = panelOf(page, locale);
    const [warm, standard] = stories(locale);

    // The shelter pulls the corner of the last field down, so the form is longer than the preview.
    await field("need").scrollIntoViewIfNeeded();
    const box = (await field("need").boundingBox())!;
    const corner = [box.x + box.width - 5, box.y + box.height - 5] as const;
    await page.mouse.move(...corner);
    await page.mouse.down();
    await page.mouse.move(corner[0], corner[1] + 500, { steps: 5 });
    await page.mouse.up();
    expect((await field("need").boundingBox())!.height).toBeGreaterThan(box.height + 300);

    await retype(page, "story", own[locale].story);
    await expect(texts).toHaveText([warm, standard], { timeout: 5000 });
    await retype(page, "story", standard.slice(0, -1));
    await toEnd(page);
    await expect(field("story")).toBeInViewport({ ratio: 1 });
    const [frames] = await Promise.all([turn(page, -10), page.waitForTimeout(600).then(() => page.keyboard.type(standard.slice(-1)))]);
    await expect(texts).toHaveText([warm]);
    expectOnlyWheel(frames, await turn(page, -10), "top");
    await expect(field("story")).toBeFocused();
  });
}
