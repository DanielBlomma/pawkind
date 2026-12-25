import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

const paths = ["/en", "/ms", "/en/shelter/paws-haven-kl", "/ms/shelter/island-animal-rescue", "/en/shelter/paws-haven-kl?edit=demo"];

// B-75 criterion 5: Discover with the map and the shelter page load nothing from another server: each request of the
// browser, at 1280 and 390 CSS px, after a scroll to the end and a click on a map dot, goes to the web app.
for (const path of paths) {
  test(`${path} loads each file from the web app only`, async ({ page, baseURL }) => {
    const urls: string[] = [];
    page.on("request", (request) => urls.push(request.url()));
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path, { waitUntil: "networkidle" });
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      if (!path.includes("/shelter/")) await page.locator("#map .map-dot").last().click();
      await page.waitForLoadState("networkidle");
    }
    expect(urls.length).toBeGreaterThan(5);
    const outside = urls.filter((url) => !url.startsWith(`${baseURL}/`) && !/^(data|blob):/.test(url));
    expect(outside).toEqual([]);
    const sources = await page.locator("link[href], script[src], img[src], iframe, source, video, audio").evaluateAll((list) =>
      list.map((el) => (el as HTMLImageElement).currentSrc || el.getAttribute("src") || el.getAttribute("href") || "frame"),
    );
    expect(sources.filter((src) => /^(https?:)?\/\//.test(src) && !src.startsWith(`${baseURL}/`))).toEqual([]);
  });
}
