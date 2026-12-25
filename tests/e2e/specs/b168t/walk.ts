import { expect, type Page } from "@playwright/test";

import { prepare } from "../b16/prototypePages";
import { setTheme } from "../themes";
import { check } from "./check";
import type { Tile } from "./tiles";

/** B-168 K2: Tab and a check of each Tab stop until the body has the focus (max presses). Returns the names. */
export async function walk(page: Page, decoder: Page, max: number, tiles: Tile[], theme: string) {
  const names: string[] = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const name = await check(page, decoder, tiles, theme);
    if (!name) return names;
    names.push(name);
  }
  throw new Error(`The body did not get the focus after ${max} Tab presses`);
}

/** Opens Discover in the theme and clicks the body. Returns the Tab limit of focus.spec.ts: its controls and the body. */
export async function open(page: Page, theme: string) {
  await prepare(page);
  await page.goto("/en");
  await expect(page.locator("main h1")).toBeVisible();
  await setTheme(page, theme);
  await page.locator("body").click({ position: { x: 1, y: 1 } });
  return (await page.locator("a[href], button, input, select, textarea, summary, [tabindex]").count()) + 1;
}
