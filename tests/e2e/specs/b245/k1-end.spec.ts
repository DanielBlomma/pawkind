import { expect } from "@playwright/test";

import { expectSaved } from "../b180/saved";
import { panelOf, stories } from "../b180/suggestions";
import { openDemo } from "../b180t/draft";
import { test } from "../consoleErrors";
import { stopClock } from "./clock";
import { expectInPlace, expectSamePlace, toEnd, topOf } from "./place";
import { typesOn } from "./typesOn";

const [warm, standard] = stories("en");

test("K1 the next field stays at the page end when a suggestion goes away above it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.clock.install();
  const { field } = await openDemo(page, "en");
  await typesOn(page, "en", () => toEnd(page));
  const before = await topOf(field("need"));
  // The story changes without the focus, as a writing tool of the browser does it.
  await field("story").evaluate((element, text) => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(element, text);
    element.dispatchEvent(new Event("input", { bubbles: true }));
  }, standard);
  await expect(panelOf(page, "en").texts).toHaveText([warm]);
  await expectSamePlace(field("need"), before);
});

test("K1 the footer stays when the save updates the editor and the panel does not change", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.clock.install();
  const { field } = await openDemo(page, "en");
  await typesOn(page, "en", () => toEnd(page));
  const go = await stopClock(page);
  await field("need").press("a");
  const link = page.getByRole("contentinfo").getByRole("link").last();
  await link.focus();
  await toEnd(page, 30);
  const before = await topOf(link);
  await go();
  await expectSaved(page, "en");
  await expectInPlace(link, before);
});
