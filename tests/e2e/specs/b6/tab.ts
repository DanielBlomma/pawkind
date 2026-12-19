import type { Page } from "@playwright/test";

/** The focused control, in the browser: its name, its outline, its place and the contrast of the outline. */
function focused() {
  const element = document.activeElement as HTMLElement;
  const style = getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  const label = element.closest("label") ?? (element.id ? document.querySelector(`label[for="${element.id}"]`) : null);
  const rgb = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  const luminance = (value: string) => {
    const [r, g, b] = rgb(value).map((c) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const a = luminance(style.outlineColor);
  // The outline sits on the first background behind the control, for example the dark header (B-51).
  let behind = element.parentElement;
  while (behind && getComputedStyle(behind).backgroundColor === "rgba(0, 0, 0, 0)") behind = behind.parentElement;
  const b = luminance(getComputedStyle(behind ?? document.body).backgroundColor);
  return {
    name: (label ?? element).textContent?.trim() ?? "",
    outline: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2,
    contrast: Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100,
    inView: rect.top >= 0 && rect.bottom <= window.innerHeight && rect.left >= 0 && rect.right <= window.innerWidth,
    rect: { top: rect.top + scrollY, bottom: rect.bottom + scrollY, left: rect.left, right: rect.right },
  };
}

/** Presses Tab and gives the focused control: its name, its outline, its place and the contrast of the outline. */
export async function tab(page: Page) {
  await page.keyboard.press("Tab");
  return page.evaluate(focused);
}
