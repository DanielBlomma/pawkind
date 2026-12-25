import { expect, type Locator, type Page } from "@playwright/test";

import { check } from "../b168t/check";
import type { Tile } from "../b168t/tiles";
import { texts, type Loc } from "../b19/login";
import { campaignUrl, hold } from "./change";
import { expectNote, imageOf, type Size } from "./kit";
import { push } from "./push";

type Case = { page: Page; decoder: Page; kit: Locator; theme: string; locale: Loc };

/**
 * On the button that has the focus: one push with the key while the API waits, then the file, then one more push. The
 * focus stays on the button before, during and after the wait, with a visible outline (b168t). It is 44 x 44 px or more.
 */
export async function pushWithKey({ page, decoder, kit, theme, locale }: Case, size: Size, key: "Enter" | "Space") {
  const { button, note } = imageOf(kit, size, locale);
  const tiles: Tile[] = [];
  const focused = async () => {
    await expect(button).toBeFocused();
    expect(await check(page, decoder, tiles, theme)).toContain(texts[locale].ShareKit.image[size].download);
  };
  await focused();
  const release = await hold(page, campaignUrl);
  await page.keyboard.press(key);
  await expectNote(note, texts[locale].ShareKit.making);
  await focused();
  await Promise.all([page.waitForEvent("download"), release()]);
  await push(page, kit, size, locale, "Milo", key);
  await focused();
  const { width, height } = (await button.boundingBox())!;
  expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  await page.unroute(campaignUrl);
}
