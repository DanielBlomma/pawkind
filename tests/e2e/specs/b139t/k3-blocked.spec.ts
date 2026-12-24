import { expect } from "@playwright/test";

import { blockClipboard } from "../b43-tester/stub";
import { test } from "../consoleErrors";
import { liveNotes } from "./ax";
import { milo, standard } from "./expected";
import { fill, kitOf, linkTo, openKit, postsOf, texts } from "./kit";

const heading = "card-milo-vaccines";

// B-139 K3 (tester): the browser blocks the copy. The live region of the post says it clearly, and the full post is
// selected to copy by hand. At 390 px the open kit has no horizontal scroll, and each Copy button is 44 × 44 px or more.
test("k3 demo 390: a blocked copy gives a clear message and selects the post", async ({ page, baseURL }) => {
  await blockClipboard(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ms/shelters/demo");
  const kit = kitOf(page, heading);
  await openKit(kit);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const t = texts.ms.ShareKit;
  for (const box of await Promise.all((await postsOf(kit).getByRole("button").all()).map((b) => b.boundingBox()))) {
    expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
  }
  const before = await liveNotes(page, heading);
  expect(before[4]).toEqual({ node: expect.any(Number), role: "status", live: "polite", text: "" });
  const post = postsOf(kit).nth(4);
  await post.getByRole("button", { name: fill(t.copy, { network: "Instagram" }), exact: true }).click();
  const message = fill(t.blocked, { network: "Instagram", language: t.languageName.ms });
  await expect.poll(async () => (await liveNotes(page, heading))[4]).toEqual({ ...before[4], text: message });
  await expect(post.locator(".share-kit-note")).toBeInViewport();
  const want = standard(milo, linkTo(baseURL, "milo-vaccines")).ms[1];
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(want);
});
