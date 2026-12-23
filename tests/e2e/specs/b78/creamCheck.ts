import { expect, type Page } from "@playwright/test";

import { discoverLook } from "./creamDiscover";
import { expectCreamLook } from "./creamExpect";
import { pageLook } from "./creamPage";

/** The look of the Discover cream list (B-78), read on Discover in the default theme. */
export async function reference(page: Page) {
  await page.goto("/en");
  await expect(page.locator(".list-chip[aria-pressed=true]")).toBeEnabled();
  return page.evaluate(discoverLook);
}

/** The open page has the look of the Discover cream list, and it shows one button or more of the kind in buttons. */
export async function expectLookOf(page: Page, discover: Awaited<ReturnType<typeof reference>>, buttons?: "primary" | "secondary") {
  const ready = buttons ? page.locator(`main .pk-button--${buttons}`).first() : page.locator("main h1");
  await expect(ready).toBeEnabled();
  expectCreamLook(await page.evaluate(pageLook), discover, buttons);
}
