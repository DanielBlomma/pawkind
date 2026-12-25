import { readFileSync } from "node:fs";

import { expect, type Locator, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { bothSizes, sizes } from "./box";
import { partOf } from "./part";
import type { Size } from "./types";

/** The preview fills its box: no empty part around it. */
async function expectFilled(preview: Locator) {
  const empty = await preview.evaluate((image) => image.parentElement!.clientHeight - image.clientHeight);
  expect(Math.abs(empty)).toBeLessThanOrEqual(1);
}

/** Opens the kit and waits for the two previews. picture: the alt text of the photo or the drawing. */
export async function openImages(kit: Locator, locale: Loc, picture: string) {
  await kit.locator("summary").click();
  for (const size of bothSizes) {
    const { preview } = partOf(kit, size, locale);
    await expect(preview).toHaveAttribute("alt", texts[locale].ShareKit.image[size].alt.replace("{picture}", picture));
    await expect(preview).toHaveJSProperty("naturalWidth", sizes[size][0]);
    await expect(preview).toHaveJSProperty("naturalHeight", sizes[size][1]);
    await expectFilled(preview);
  }
}

/** One push with the keyboard: the file, the result in the note, and the focus that stays on the button. */
export async function download(page: Page, kit: Locator, size: Size, locale: Loc) {
  const { button, note } = partOf(kit, size, locale);
  // focus() does not scroll to a button that has the focus.
  await button.scrollIntoViewIfNeeded();
  await button.focus();
  const [file] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")]);
  await expect(note).toHaveText(texts[locale].ShareKit.image[size].done);
  await expect(note).toBeInViewport();
  await expect(button).toBeFocused();
  return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) };
}
