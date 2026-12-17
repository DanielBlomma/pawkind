import { pictures } from "./b15t-flow";
import { expect, tabTo, test } from "./b15t";
import { focusOutline } from "./b15t-focus";
import { states } from "./b15t-k5";

// K5: at 320 CSS px, Tab reaches each control in main, and the focused control shows a focus outline
// of 2 CSS px or more with a contrast of 3:1 or more against the surface behind it.
const focusable = "main :is(a[href], button, select, input)";

for (const [name, reach] of Object.entries(states)) {
  test(`/en sponsor ${name}: Tab reaches each control in main with a visible focus`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await reach(page, "en");
    const all = page.locator(focusable);
    const count = await all.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const control = all.nth(i);
      await tabTo(page, control);
      await expect(control).toBeInViewport();
      const outline = await control.evaluate(focusOutline);
      const where = await control.evaluate((e) => e.outerHTML.slice(0, 80));
      expect(outline.style, where).not.toBe("none");
      expect(outline.width, where).toBeGreaterThanOrEqual(2);
      expect(outline.ratio, where).toBeGreaterThanOrEqual(3);
    }
    if (name === "dashboard") await pictures(page, "k5");
  });
}
