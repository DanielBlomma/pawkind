import path from "node:path";

import { expect, test as base, type Locator, type Page } from "@playwright/test";

/** The acceptance tests of the donation amount step and the review page (B-9, criteria 1 to 5). */

// Each test fails on a page error or a console error.
export const test = base.extend<{ errors: void }>({
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`${message.text()} ${message.location().url}`);
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});

/** The screenshots of the proof go to BEVIS_DIR, only when it is set. The picture is the viewport at the given element. */
export async function proof(page: Page, name: string, at: Locator) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  await at.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
}

/** The proof of the page at the h1. */
export const proofAtTitle = (page: Page, name: string) => proof(page, name, page.getByRole("heading", { level: 1 }));
