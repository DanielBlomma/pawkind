import { expect, type Page } from "@playwright/test";

import { allOn, allOnAttributes } from "./data";
import { attributes } from "./page";

/** The two modes of the settings tests: the saved choices and the attributes that the page must show for them. */
export const modes = [
  { name: "standard", storage: {}, attributes: {} },
  { name: "all settings on", storage: allOn, attributes: allOnAttributes },
];

/** Opens the path with the saved choices of the mode, and checks that the page applies them before the first Tab. */
export async function open(page: Page, path: string, mode: (typeof modes)[number]) {
  await page.addInitScript((values) => {
    for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
  }, mode.storage as Record<string, string>);
  await page.goto(path);
  expect(await attributes(page)).toEqual(mode.attributes);
}
