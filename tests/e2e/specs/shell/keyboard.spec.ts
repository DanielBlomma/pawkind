import { expect, type Page } from "@playwright/test";

import { test } from "../consoleErrors";

/** Presses Tab and gives the name, the outline and the place of the focused control. */
async function tab(page: Page) {
  await page.keyboard.press("Tab");
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element || element === document.body) return null;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return {
      name: element.textContent?.trim() ?? "",
      outline: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2,
      inView: rect.top >= 0 && rect.left >= 0 && rect.right <= window.innerWidth,
    };
  });
}

test("a keyboard user reaches each shell control in order, with a visible focus", async ({ page }) => {
  await page.goto("/en/help");
  const expected = ["Skip to main content", "PawKind", "Discover", "For shelters", "For sponsors", "How it works"];
  expected.push("EN English", "BM Bahasa Melayu", "Donate");
  const reached = [];
  for (let i = 0; i < expected.length; i++) reached.push(await tab(page));
  expect(reached.map((control) => control?.name)).toEqual(expected);
  for (const control of reached) {
    expect(control, control?.name).toMatchObject({ outline: true, inView: true });
  }
});

test("the skip link moves the focus to the main content", async ({ page }) => {
  await page.goto("/en");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  // The next Tab goes to the first control in the main content, not back to the header.
  await page.keyboard.press("Tab");
  const inMain = await page.evaluate(() => document.querySelector("main")?.contains(document.activeElement));
  expect(inMain).toBe(true);
});
