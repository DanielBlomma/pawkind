import { expect, test } from "@playwright/test";

for (const locale of ["en", "ms"]) {
  test(`/${locale}/campaigns/milo-vaccines has one h1 and no skipped heading level`, async ({ page }) => {
    await page.goto(`/${locale}/campaigns/milo-vaccines`);
    const levels = await page.locator("h1, h2, h3, h4, h5, h6").evaluateAll((headings) =>
      headings.map((heading) => Number(heading.tagName[1])),
    );
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i++) expect(levels[i]).toBeLessThanOrEqual(levels[i - 1] + 1);
  });
}

test("the Donate button opens the donation flow of this campaign", async ({ page }) => {
  await page.goto("/en/campaigns/bella-leg-surgery");
  await expect(page).toHaveTitle("Leg surgery for Bella – PawKind demo");
  await expect(page.getByRole("img", { name: "A demo drawing of a dog, not a photo of Bella" })).toBeVisible();
  await page.getByRole("link", { name: "Donate to Bella" }).click();
  await expect(page).toHaveURL("/en/campaigns/bella-leg-surgery/donate");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Donate to Bella");
  await expect(page.getByText("Simulated", { exact: true })).toBeVisible();
  await expect(page.getByText("Leg surgery for Bella")).toBeVisible();
});

// A path with a dot (a link copied with the full stop of a sentence) must also give the Malay page.
for (const path of [
  "/ms/campaigns/no-such-campaign",
  "/ms/campaigns/no-such-campaign/donate",
  "/ms/campaigns/milo-vaccines.",
  "/ms/campaigns/milo-vaccines./donate",
]) {
  test(`${path} gives 404 and a clear page with a link to the browse page`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kempen tidak ditemui");
    await page.getByRole("link", { name: "Cari kempen untuk dibantu" }).click();
    await expect(page).toHaveURL("/ms");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}

test.describe("at 320 CSS px", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const path of ["/ms/campaigns/milo-vaccines", "/ms/campaigns/milo-vaccines/donate", "/ms/campaigns/no-such-campaign"]) {
    test(`each link in the content of ${path} is 44x44 CSS px or more`, async ({ page }) => {
      await page.goto(path);
      const links = page.locator("main a");
      expect(await links.count()).toBeGreaterThan(0);
      for (const link of await links.all()) {
        const box = await link.boundingBox();
        const name = await link.evaluate((element) => element.outerHTML.slice(0, 80));
        expect(box?.width, name).toBeGreaterThanOrEqual(44);
        expect(box?.height, name).toBeGreaterThanOrEqual(44);
      }
    });
  }
});
