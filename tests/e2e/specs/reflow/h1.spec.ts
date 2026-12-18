import { expect, test } from "@playwright/test";

// The widths around the 25rem heading breakpoint (400 CSS px), plus 320 CSS px and 200% zoom.
for (const width of [320, 385, 390, 400, 401, 640]) {
  test(`at ${width} CSS px, the h1 grows with larger text and with the browser text size`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    const sizes = () =>
      page.evaluate(() => ({
        h1: parseFloat(getComputedStyle(document.querySelector("h1")!).fontSize),
        body: parseFloat(getComputedStyle(document.body).fontSize),
      }));
    await page.goto("/ms/settings");
    const standard = await sizes();

    await page.getByRole("checkbox", { name: "Teks lebih besar" }).check();
    const large = await sizes();
    expect(large.body).toBeGreaterThan(standard.body);
    expect(large.h1).toBeGreaterThan(standard.h1);

    // The browser text size: two times the default font size of Chromium.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Page.setFontSizes", { fontSizes: { standard: 32 } });
    await page.reload();
    const browserLarge = await sizes();
    expect(browserLarge.body).toBeGreaterThan(large.body);
    expect(browserLarge.h1).toBeGreaterThan(large.h1);
  });
}
