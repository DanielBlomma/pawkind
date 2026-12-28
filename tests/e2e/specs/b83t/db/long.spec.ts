import { expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

import { queueItem } from "../../b26/moderator";
import { test } from "../../consoleErrors";
import { pdfBytes } from "../../pdfFile";
import { pictures } from "../picture";
import { moderator, showsOnly } from "../queue";
import { sendToReview } from "../steps";

/** B-83 edge case: the longest file name (255 characters, no space) fits in the queue item at 390 CSS px. */
test("long: a 255-character file name wraps in the queue at 390 CSS px", async ({ page, browser }) => {
  const file = { name: `${"a".repeat(251)}.pdf`, mimeType: "application/pdf", buffer: pdfBytes() };
  const title = `Kiki long ${randomUUID().slice(0, 8)}`;
  await sendToReview(page, "en", file, title);

  const mod = await moderator(browser, "en");
  const item = queueItem(mod.page, title);
  await showsOnly(item, "en", file);
  await pictures(mod.page, item, "long");
  await mod.page.setViewportSize({ width: 390, height: 1000 });
  const [box, line] = [await item.boundingBox(), await item.locator(".moderation-evidence li").boundingBox()];
  expect(line!.x + line!.width).toBeLessThanOrEqual(box!.x + box!.width);
  expect(await mod.page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(mod.errors()).toEqual([]);
});
