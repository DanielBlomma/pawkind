import { expect, type Locator, type Page } from "@playwright/test";

import { snap } from "../../b26/db/tester/shots";
import { axeInEachTheme } from "../../b62/axe";
import { expectNoScroll, expectSeen } from "../../donate/b21t/seen";

/** A person can read each of these elements at 1280 and 390, with no axe issue. Then it takes the two pictures. */
export async function expectShown(page: Page, elements: Locator, name: string) {
  await axeInEachTheme(page);
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expectNoScroll(page, width);
    for (const element of await elements.all()) await expectSeen(element);
  }
  await snap(page, name);
}
