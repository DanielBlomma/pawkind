import { devices, expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { affected, title } from "./paths";
import { seeAtWidths } from "./seen";

// K2: the server HTML of each /api path with no route handler has lang="en" and the title of the English 404 page.
test.use({ document404: true });
const googlebot = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const agents = { Googlebot: googlebot, Chrome: devices["Desktop Chrome"].userAgent };

for (const [agent, userAgent] of Object.entries(agents)) {
  for (const path of [...affected, "/api/help?x=1"]) {
    test(`${agent}: the server HTML of ${path} is the English 404 page`, async ({ request }) => {
      const answer = await request.get(path, { headers: { "User-Agent": userAgent }, maxRedirects: 0 });
      expect(answer.status()).toBe(404);
      expect(answer.headers()["content-type"]).toBe("text/html; charset=utf-8");
      const html = await answer.text();
      expect(html).toMatch(/^<!DOCTYPE html><html lang="en"/);
      expect(html).toContain(`<title>${title}</title>`);
      expect(html).toMatch(/<h1[^>]*>Page not found<\/h1>/);
      expect(html).not.toContain("__next_error__");
    });
  }
}

test.describe("Googlebot with JavaScript off", () => {
  test.use({ userAgent: googlebot, javaScriptEnabled: false });
  test("/api/shelters/login shows the English 404 page", async ({ page }) => {
    expect((await page.goto("/api/shelters/login"))?.status()).toBe(404);
    expect(new URL(page.url()).pathname).toBe("/api/shelters/login");
    expect(await page.evaluate(() => navigator.userAgent)).toBe(googlebot);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page).toHaveTitle(title);
    await seeAtWidths(page, "k2");
  });
});
