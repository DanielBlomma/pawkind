import { expect, type Locator, type Page } from "@playwright/test";

import type { editor } from "../b180/editor";
import { parts, words } from "./words";

declare global {
  interface Window {
    samePage?: boolean;
  }
}

/** Runs in the page: two frames from now, does the preview draw exactly this text in one element? */
async function drawn(text: string) {
  for (let count = 0; count < 2; count++) await new Promise(requestAnimationFrame);
  const all = [...document.querySelectorAll("main article h2, main article p")];
  const found = all.find((element) => element.textContent === text);
  if (!found) return false;
  const { width, height } = found.getBoundingClientRect();
  return found.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && width > 0 && height > 0;
}

/** Types one key, and gives the text when the preview does not draw it before the next key. */
async function press(page: Page, field: Locator, key: string) {
  await field.pressSequentially(key);
  const text = (await field.inputValue()).trim();
  return (await page.evaluate(drawn, text)) ? [] : [text];
}

/** Types the three parts. The preview has the exact text after each key, on the same page: no new page and no reload. */
export async function typeLive(page: Page, { field }: ReturnType<typeof editor>, locale: "en" | "ms") {
  const url = page.url();
  await page.evaluate(() => void (window.samePage = true));
  const missed: string[] = [];
  for (const part of parts) {
    await field(part).fill("");
    for (const key of words[locale][part]) missed.push(...(await press(page, field(part), key)));
    await expect(field(part)).toHaveValue(words[locale][part]);
  }
  expect(missed).toEqual([]);
  expect([await page.evaluate(() => window.samePage), page.url()]).toEqual([true, url]);
}
