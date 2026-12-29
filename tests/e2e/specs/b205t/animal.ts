import { expect, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { centres, look } from "./paint";
import { corners, type Animal } from "./photo";

/** JPEG changes a colour a little. The colours of the two animals are more than 100 apart in each corner. */
const tolerance = 25;
const near = (a: number[], b: number[]) => a.every((value, i) => Math.abs(value - b[i]) <= tolerance);

/** The file at the address is the full photo of this animal, and no corner is as in the photo of the other animal. */
export async function expectAnimal(page: Page, url: string, animal: Animal) {
  const { type, size, colors } = await page.evaluate(look, [url, centres] as const);
  expect([type, ...size]).toEqual(["image/jpeg", 5000, 5000]);
  const other = corners[animal === "cat" ? "dog" : "cat"];
  expect(colors.map((color, i) => near(color, corners[animal][i])), `${animal}: ${colors.join(" | ")}`).toEqual([true, true, true, true]);
  expect(colors.map((color, i) => near(color, other[i]))).toEqual([false, false, false, false]);
}

/** After a reload, the member sees the own photo as the shelter photo. */
export async function expectOwnPhoto(page: Page, animal: Animal) {
  await page.reload();
  const hero = page.locator(".shelter-hero-photo");
  await expectSeen(hero);
  await hero.scrollIntoViewIfNeeded();
  await expectAnimal(page, await hero.evaluate((element) => getComputedStyle(element).backgroundImage.slice(5, -2)), animal);
}
