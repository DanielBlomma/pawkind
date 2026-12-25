import { expect, type Locator, type Page } from "@playwright/test";

import { texts, type Loc } from "./b12t";
import { milo } from "./b14u";
import { approveDemo } from "./demoStore";

/**
 * Sends the update to the demo moderator, then publishes it as the demo moderator and opens the campaign page (B-181).
 * click: how the test pushes the send button.
 */
export async function sendUpdate(page: Page, locale: Loc, click = (button: Locator) => button.click()) {
  await click(page.getByRole("main").getByRole("button", { name: texts[locale].Update.send }));
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
  await approveDemo(page);
  await page.goto(`/${locale}/campaigns/${milo.id}#updates`);
}
