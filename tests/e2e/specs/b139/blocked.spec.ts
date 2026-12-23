import { expect } from "@playwright/test";

import { blockClipboard } from "../b43-tester/stub";
import { test } from "../consoleErrors";
import { fill, openKit, posts, texts } from "./kit";

// When the browser blocks the copy, the live region says it, and the text of the post is selected to copy by hand.
test("a blocked copy gives a clear message and selects the full post", async ({ page }) => {
  await blockClipboard(page);
  await openKit(page, "ms");
  const t = texts.ms.ShareKit;
  const post = posts(page).nth(4);
  await post.getByRole("button", { name: fill(t.copy, { network: "Instagram" }) }).click();
  await expect(post.locator(".share-kit-note")).toBeInViewport();
  await expect(post.locator(".share-kit-note")).toHaveText(fill(t.blocked, { network: "Instagram", language: t.languageName.ms }));
  const text = await post.locator(".share-kit-text").textContent();
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(text);
  await expect(post.locator(".share-kit-text")).toHaveCSS("user-select", "all");
});
