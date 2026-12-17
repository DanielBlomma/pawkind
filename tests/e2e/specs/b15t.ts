import { expect, test as base, type Locator, type Page } from "@playwright/test";

/** B-15 tester specs. The test fails on a console error or a page error. */
export const test = base.extend<{ errors: void }>({
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (m) => void (m.type() === "error" && errors.push(m.text())));
    page.on("pageerror", (e) => errors.push(e.message));
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});
export { expect };

/** Presses Tab until the target has the focus. */
export async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 100; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((e) => e === document.activeElement).catch(() => false)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

/** The visible lines of an element, with a normal space for the no-break space. */
export const lines = (target: Locator) =>
  target.evaluate((e) => (e as HTMLElement).innerText.replace(/\u00a0/g, " ").split("\n").map((l) => l.trim()).filter(Boolean));

/** The [term, value] rows of the summary lists. */
export const rows = (page: Page) =>
  page.locator(".donate-summary > div").evaluateAll((divs) => divs.map((d) => (d as HTMLElement).innerText.replace(/\u00a0/g, " ").split("\n")));
