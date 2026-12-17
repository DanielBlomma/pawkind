import { expect, test } from "./b15t";
import { controls, states } from "./b15t-k5";
import { pageLayout } from "./b15t-k5-layout";

// K5: at 320 and 390 CSS px (390 is near the 25rem heading breakpoint), with standard and with Larger text:
// no side scroll, nothing outside the page, each control 44x44 CSS px or more, and no heading word that breaks inside the word.
for (const width of [320, 390]) {
  for (const text of ["standard", "large"]) {
    for (const locale of ["en", "ms"] as const) {
      for (const [name, reach] of Object.entries(states)) {
        test(`/${locale} sponsor ${name} at ${width} CSS px with ${text} text`, async ({ page }) => {
          await page.addInitScript((value) => localStorage.setItem("pawkind-text-size", value), text);
          await page.setViewportSize({ width, height: 640 });
          await reach(page, locale);
          if (text === "large") await expect(page.locator("html")).toHaveAttribute("data-text-size", "large");
          const result = await page.evaluate(pageLayout, controls);
          expect(result).toEqual({ scroll: 0, outside: [], small: [], broken: [] });
          const proof = width === 320 && name.includes("dashboard") && process.env.BEVIS_DIR;
          if (proof) await page.screenshot({ path: `${proof}/k5-${locale}-${name.replace(" ", "-")}-${text}-320.png`, fullPage: true });
        });
      }
    }
  }
}
