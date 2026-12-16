import { expect, test } from "@playwright/test";

test("a keyboard user searches, filters, clears and opens a campaign", async ({ page }) => {
  await page.goto("/en");
  const status = page.getByRole("status").filter({ hasText: /campaigns? found/ });
  await expect(status).toHaveText("8 campaigns found");

  // The skip link, then the first control in the main content is the search field.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  const search = page.getByRole("searchbox", { name: "Search campaigns" });
  await expect(search).toBeFocused();

  await page.keyboard.type("zebra");
  await expect(status).toHaveText("No campaigns found");
  await expect(page.getByText("No campaign matches your search and filters.")).toBeVisible();
  await expect(page.locator(".browse-list > li")).toHaveCount(0);

  // Search field, Animal, Location, Type of help, then the clear button.
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Clear search and filters" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("8 campaigns found");
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");

  // A native select changes with the arrow keys.
  await page.keyboard.press("Tab");
  const species = page.getByRole("combobox", { name: "Animal" });
  await expect(species).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(species).toHaveValue("cat");
  await expect(status).toHaveText("3 campaigns found");

  // Location, Type of help, the clear button, then the link of the first card.
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  const link = page.getByRole("link", { name: "Vaccines for Milo" });
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines");
});

test.describe("at 320 CSS px", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("each control of the browse list is 44x44 CSS px or more", async ({ page }) => {
    await page.goto("/ms");
    await page.getByRole("searchbox", { name: "Cari kempen" }).fill("a");
    const controls = page.locator(".browse-filters input, .browse-filters select, main button, .browse-list a");
    const count = await controls.count();
    expect(count).toBeGreaterThan(5);
    for (const control of await controls.all()) {
      const box = await control.boundingBox();
      const name = await control.evaluate((element) => element.outerHTML.slice(0, 80));
      expect(box?.width, name).toBeGreaterThanOrEqual(44);
      expect(box?.height, name).toBeGreaterThanOrEqual(44);
    }
  });
});

for (const width of [640, 1280]) {
  test.describe(`at ${width} CSS px`, () => {
    test.use({ viewport: { width, height: 720 } });

    for (const locale of ["en", "ms"]) {
      test(`/${locale} shows the filters in two columns, and in one column in the simplified view`, async ({ page }) => {
        const lefts = () =>
          page.locator(".browse-filters > .pk-field").evaluateAll((fields) =>
            fields.map((field) => Math.round(field.getBoundingClientRect().left)),
          );
        await page.goto(`/${locale}`);
        expect(new Set(await lefts()).size).toBe(2);

        await page.evaluate(() => localStorage.setItem("pawkind-view", "simple"));
        await page.reload();
        await expect(page.locator("html")).toHaveAttribute("data-view", "simple");
        expect(new Set(await lefts()).size).toBe(1);
      });
    }
  });
}
