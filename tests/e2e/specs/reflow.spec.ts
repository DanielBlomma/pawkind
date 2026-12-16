import { expect, test } from "@playwright/test";

import { locales, pages, saveReceipt, saveSettings, settingModes } from "./pages";

// 320 CSS px is the smallest mobile width. 1280x720 at 200% zoom gives the same CSS width as 640x360.
const viewports = [
  { name: "320 CSS px", width: 320, height: 640 },
  { name: "200% zoom", width: 640, height: 360 },
];

for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const mode of settingModes) {
      for (const locale of locales) {
        for (const path of pages) {
          test(`/${locale}${path} has no horizontal scroll and no content outside the page (${mode.name})`, async ({ page }) => {
            await saveSettings(page, mode.storage);
            await saveReceipt(page);
            await page.goto(`/${locale}${path}`);
            // The receipt page shows its content after the browser reads the storage.
            await expect(page.locator("main h1")).toBeVisible();
            const result = await page.evaluate(() => {
              const width = document.documentElement.clientWidth;
              const outside = [...document.body.querySelectorAll("*")]
                .filter((element) => {
                  const rect = element.getBoundingClientRect();
                  return rect.width > 0 && (rect.left < -0.5 || rect.right > width + 0.5);
                })
                .map((element) => element.outerHTML.slice(0, 80));
              return { scroll: document.documentElement.scrollWidth - width, outside };
            });
            expect(result).toEqual({ scroll: 0, outside: [] });
          });

          test(`/${locale}${path} has no heading word that breaks inside the word (${mode.name})`, async ({ page }) => {
            await saveSettings(page, mode.storage);
            await saveReceipt(page);
            await page.goto(`/${locale}${path}`);
            // The receipt page shows its content after the browser reads the storage.
            await expect(page.locator("main h1")).toBeVisible();
            // overflow-wrap breaks a long word without a hyphen. Each word must fit on one line of its heading.
            const broken = await page.locator("h1, h2").evaluateAll((headings) =>
              headings.flatMap((heading) =>
                (heading.textContent ?? "").split(/\s+/).filter((word) => {
                  const probe = document.createElement("span");
                  probe.style.whiteSpace = "nowrap";
                  probe.textContent = word;
                  heading.append(probe);
                  const tooWide = probe.getBoundingClientRect().width > heading.clientWidth + 0.5;
                  probe.remove();
                  return tooWide;
                }),
              ),
            );
            expect(broken).toEqual([]);
          });
        }
      }
    }

    test("each shell control is 44x44 CSS px or more", async ({ page }) => {
      await page.goto("/ms/help");
      const controls = page.locator("body > a, header a, header select");
      expect(await controls.count()).toBe(10);
      for (const control of await controls.all()) {
        const box = await control.boundingBox();
        const name = await control.evaluate((element) => element.outerHTML.slice(0, 80));
        expect(box?.width, name).toBeGreaterThanOrEqual(44);
        expect(box?.height, name).toBeGreaterThanOrEqual(44);
      }
    });
  });
}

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
