import type { Locator, Page } from "@playwright/test";

import type { SceneClock } from "./clock";
import { show } from "./viewer";

/** The page "opens at" a place: the first picture of the scene (step 1) has the page at this place. */
export async function opensAt(page: Page, clock: SceneClock, step: string, target: Locator) {
  await page.goto(clock.scene.page);
  await show(target);
  await clock.picture(step);
  clock.restart();
}
