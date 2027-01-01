import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b12t";
import { editor } from "../b180/editor";
import { panelOf, stories } from "../b180/suggestions";
import { watchPanel } from "../b180t/watch";
import { words } from "../b180t/words";
import { stopClock } from "./clock";
import { expectSamePlace, topOf } from "./place";

const now = (page: Page) => page.evaluate(() => performance.now());

/**
 * Types a story, goes to the next field at once, and types there while the second suggestion appears. The field stays at
 * its place, and the suggestion appears within five seconds after the story. scroll: what the shelter does before it.
 */
export async function typesOn(page: Page, locale: Loc, scroll = async () => {}) {
  const { field } = editor(page, locale);
  const { texts } = panelOf(page, locale);
  const need = field("need");
  await watchPanel(page, stories(locale));
  const go = await stopClock(page);
  const start = await now(page);
  await field("story").fill(words[locale].story);
  await need.click();
  await need.pressSequentially(" Luna");
  await scroll();
  const before = await topOf(need);
  expect(await texts.allTextContents()).toHaveLength(1);

  await go();
  await expect(texts).toHaveText(stories(locale), { timeout: 5000 });
  await expectSamePlace(need, before);
  // The first frame that draws the two suggestions.
  await page.waitForFunction((from) => window.panel.ready > from, start);
  expect((await page.evaluate(() => window.panel.ready)) - start).toBeLessThan(5000);
  await need.pressSequentially(" 2");
  await expectSamePlace(need, before);
  await expect(need).toHaveValue(/ Luna 2/);
}
