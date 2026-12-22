import type { Page } from "@playwright/test";

/** In the browser: scrollY, the tag of the focused element, the top of it and the height of the viewport. */
export const focusState = () => ({
  y: scrollY,
  tag: document.activeElement?.tagName,
  top: document.activeElement?.getBoundingClientRect().top ?? -1,
  height: innerHeight,
});

/** Opens the page, gives the footer link the keyboard focus and presses Enter. */
export async function openFromFooter(page: Page, path: string, name: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await page.getByRole("contentinfo").getByRole("link", { name, exact: true }).focus();
  await page.keyboard.press("Enter");
}
