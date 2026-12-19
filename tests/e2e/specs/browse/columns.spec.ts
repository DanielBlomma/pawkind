import { expect, test, type Page } from "@playwright/test";

/** The left edge of each filter field, in the browser. */
const fieldLefts = (fields: Element[]) => fields.map((field) => Math.round(field.getBoundingClientRect().left));
const lefts = (page: Page) => page.locator(".browse-filters > .pk-field").evaluateAll(fieldLefts);

for (const width of [640, 1280]) {
  test.describe(`at ${width} CSS px`, () => {
    test.use({ viewport: { width, height: 720 } });

    for (const locale of ["en", "ms"]) {
      test(`/${locale} shows the filters in two columns, and in one column in the simplified view`, async ({ page }) => {
        await page.goto(`/${locale}`);
        expect(new Set(await lefts(page)).size).toBe(2);

        await page.evaluate(() => localStorage.setItem("pawkind-view", "simple"));
        await page.reload();
        await expect(page.locator("html")).toHaveAttribute("data-view", "simple");
        expect(new Set(await lefts(page)).size).toBe(1);
      });
    }
  });
}
