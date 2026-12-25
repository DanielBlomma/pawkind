import { expect } from "@playwright/test";

import { blockClipboard } from "../b43-tester/stub";
import { test } from "../consoleErrors";
import { fill, openKit, posts, texts } from "./kit";

// At 390 × 844, a Copy button at the bottom of the window: the note of the copy scrolls into view, and the focus stays.
for (const blocked of [false, true]) {
  test(`390: the note of a ${blocked ? "blocked " : ""}copy is visible after a push at the bottom of the screen`, async ({ page, context }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    if (blocked) await blockClipboard(page);
    else await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openKit(page, "en");
    const t = texts.en.ShareKit;
    const button = posts(page).first().getByRole("button", { name: fill(t.copy, { network: "Facebook" }) });
    const box = (await button.boundingBox())!;
    // The full button just above the bottom edge.
    await page.evaluate((y) => window.scrollBy(0, y), box.y + box.height - 844 + 2);
    await expect(button).toBeInViewport({ ratio: 1 });
    await button.focus();
    await page.keyboard.press("Enter");
    const values = { network: "Facebook", language: t.languageName.en };
    const note = posts(page).first().locator(".share-kit-note");
    await expect(note).toHaveText(fill(blocked ? t.blocked : t.copied, values));
    await expect(note).toBeInViewport({ ratio: 1 });
    await expect(button).toBeFocused();
  });
}
