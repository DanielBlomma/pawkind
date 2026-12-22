import type { Page } from "@playwright/test";

import { outlineContrast } from "./contrast";

/** The focused control, in the browser: its name, its outline, its place and the backgrounds behind the outline. */
function focused() {
  const element = document.activeElement as HTMLElement;
  const style = getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  const label = element.closest("label") ?? (element.id ? document.querySelector(`label[for="${element.id}"]`) : null);
  // The outline sits on the backgrounds behind the control, for example the dark header (B-51), up to an opaque one.
  // The skip link is over the header that follows it, so its outline sits on the header.
  const skip = element.matches(".shell-skip-link");
  const backgrounds: string[] = [];
  const first = skip ? document.querySelector("header") : element.parentElement;
  for (let behind = first; behind; behind = behind.parentElement) {
    const colour = getComputedStyle(behind).backgroundColor;
    if (colour === "rgba(0, 0, 0, 0)") continue;
    backgrounds.push(colour);
    if (!colour.startsWith("rgba")) break;
  }
  return {
    name: (label ?? element).textContent?.trim() ?? "",
    outline: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2,
    outlineColor: style.outlineColor,
    backgrounds,
    inView: rect.top >= 0 && rect.bottom <= window.innerHeight && rect.left >= 0 && rect.right <= window.innerWidth,
    rect: { top: rect.top + scrollY, bottom: rect.bottom + scrollY, left: rect.left, right: rect.right },
  };
}

/** Presses the key (Tab or Shift+Tab) and gives the focused control, with the contrast of its outline. */
export async function tab(page: Page, key = "Tab") {
  await page.keyboard.press(key);
  const control = await page.evaluate(focused);
  return { ...control, contrast: outlineContrast(control.outlineColor, control.backgrounds) };
}
