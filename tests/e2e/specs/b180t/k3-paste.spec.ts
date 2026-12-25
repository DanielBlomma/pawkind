import { expect } from "@playwright/test";

import { expectSaved } from "../b180/saved";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { expectNoSideScroll, openDemo } from "./draft";

// Lines, two spaces, an emoji, quotes, HTML and one very long word. The limit cuts it in the long word.
const start = "Luna's first day:\n\n  \"hello\"  <b>cat</b> & 🐾\n";
const pasted = start + "w".repeat(1200);

/** K3: the field takes 1,000 characters of a very long paste, and each of them is there after a reload. */
for (const width of [1280, 390]) {
  test(`${width}: K3 a paste of a very long story keeps its first 1,000 characters after a reload`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize({ width, height: 900 });
    const { field, preview } = await openDemo(page, "en");
    const expected = pasted.slice(0, 1000);
    await page.evaluate((text) => navigator.clipboard.writeText(text), pasted);
    await field("story").fill("");
    await field("story").press("ControlOrMeta+v");
    await expect(field("story")).toHaveValue(expected);
    await expectSaved(page, "en");
    expect((await readDemo(page)).campaigns[0].parts?.story).toBe(expected);
    await expectNoSideScroll(page);
    await page.reload();
    await expect(field("story")).toHaveValue(expected);
    expect(await preview.locator("p", { hasText: "first day" }).evaluate((element) => element.textContent)).toBe(expected);
    await expect(preview.locator("b")).toHaveCount(0);
    await expectNoSideScroll(page);
  });
}
