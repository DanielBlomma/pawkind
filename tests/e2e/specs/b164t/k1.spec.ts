import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { expectPageInLocale } from "../not-found/locale";
import { affected, edges, title } from "./paths";
import { seeAtWidths } from "./seen";

// K1: each /api path with no route handler gives status 404 and the English 404 page, with JavaScript on and off.
test.use({ document404: true });
const cases = [...affected.map((path) => ({ path, url: path, redirect: undefined })), ...edges];

for (const javaScriptEnabled of [true, false]) {
  test.describe(`JavaScript ${javaScriptEnabled ? "on" : "off"}`, () => {
    test.use({ javaScriptEnabled });
    for (const { path, url, redirect } of cases) {
      test(`${path} gives status 404 and the English 404 page`, async ({ page }) => {
        const first = await page.request.get(path, { maxRedirects: 0 });
        expect(first.status()).toBe(redirect?.[0] ?? 404);
        expect(first.headers().location).toBe(redirect?.[1]);

        expect((await page.goto(path))?.status()).toBe(404);
        const address = new URL(page.url());
        expect(address.pathname + address.search).toBe(url);
        await expectPageInLocale(page, "en");
        await expect(page).toHaveTitle(title);
        await seeAtWidths(page, javaScriptEnabled && path === "/api/help" ? "k1" : undefined);
      });
    }

    test("the Discover link of /api/help opens Discover in English", async ({ page }) => {
      await page.goto("/api/help");
      await page.getByRole("main").getByRole("link", { name: "Go to Discover" }).click();
      await expect(page).toHaveURL(/\/en$/);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
    });
  });
}
