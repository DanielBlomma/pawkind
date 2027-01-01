import { expect, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import type { Loc } from "../b12t";
import { panelOf, stories } from "../b180/suggestions";
import { expectSteady } from "./steady";
import { startTrack } from "./track";

/**
 * The story has the earlier text. One more letter shows the button for the earlier text, and the delete key hides it. The
 * story has the focus and stays at its place, from before each key.
 */
export async function expectEarlierButton(page: Page, locale: Loc) {
  const { t, panel } = panelOf(page, locale);
  const back = panel.getByRole("button", { name: t.back });
  const story = page.locator("#nc-story");
  const both = stories(locale);
  await story.press("End");
  await expect(back).toHaveCount(0);

  await startTrack(story);
  await page.waitForTimeout(100);
  await page.keyboard.type("x");
  await expectSeen(back);
  await expectSteady(page, both, both);

  await startTrack(story);
  await page.waitForTimeout(100);
  await page.keyboard.press("Backspace");
  await expect(back).toHaveCount(0);
  await expectSteady(page, both, both);
}
