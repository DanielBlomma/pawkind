import { readFileSync, writeFileSync } from "node:fs";

import { expect, type Locator, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { imageOf, type Size } from "./kit";

const names = { en: { square: "square", vertical: "vertical" }, ms: { square: "segi-empat-sama", vertical: "menegak" } };

/** Keeps the file in the folder B143_FILES, only when it is set, so that a person can look at it. */
function keep(name: string, bytes: Buffer) {
  const dir = process.env.B143_FILES;
  if (dir) writeFileSync(`${dir}/${name}`, bytes);
}

/**
 * One push with the mouse, or with a key on the button that has the focus. The file has the name of the animal, and the
 * note says the result in the language of the page. Gives the bytes of the file on the disk.
 */
export async function push(page: Page, kit: Locator, size: Size, locale: Loc, animal = "Milo", key?: "Enter" | "Space") {
  const { button, note } = imageOf(kit, size, locale);
  const [file] = await Promise.all([page.waitForEvent("download"), key ? page.keyboard.press(key) : button.click()]);
  await expect(note).toHaveText(texts[locale].ShareKit.image[size].done);
  await expect(note).toBeInViewport();
  expect(file.suggestedFilename()).toBe(`${animal}-${names[locale][size]}.jpg`);
  const bytes = readFileSync(await file.path());
  keep(`${locale}-${page.viewportSize()?.width}-${bytes.length}-${file.suggestedFilename()}`, bytes);
  return bytes;
}
