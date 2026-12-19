import { expect, type Browser } from "@playwright/test";

import { consoleErrors } from "../consoleErrors";

/** A second page in a context of its own (axe needs it), with the same console check as the test page (#2414). */
export async function watchedPage(browser: Browser) {
  const page = await (await browser.newContext()).newPage();
  const errors = consoleErrors(page);
  return { page, noErrors: () => expect(errors()).toEqual([]) };
}
