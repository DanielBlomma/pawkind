import type { Page } from "@playwright/test";

/** The element with the focus: its name, its outline and the first background behind it. Null on the body. */
export function focusOf(page: Page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    if (!element || element === document.body) return null;
    const style = getComputedStyle(element);
    let background = "rgba(0, 0, 0, 0)";
    for (let parent = element.parentElement; parent && background === "rgba(0, 0, 0, 0)"; parent = parent.parentElement) {
      background = getComputedStyle(parent).backgroundColor;
    }
    const label = element.id ? document.querySelector(`label[for="${element.id}"]`)?.textContent : null;
    return {
      name: `${element.tagName.toLowerCase()} "${label ?? element.closest("label")?.textContent ?? element.textContent?.trim()}"`,
      style: style.outlineStyle,
      width: parseFloat(style.outlineWidth),
      colour: style.outlineColor,
      background,
    };
  });
}
