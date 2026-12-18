import type { Page } from "@playwright/test";

/** The visible controls and the visible text of a page, as a user can find and use them. */
export function functions(page: Page) {
  return page.evaluate(() => {
    const controls = [...document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea")]
      .filter((element) => element.checkVisibility() && element.getBoundingClientRect().width > 0)
      .map((element) => {
        const label = element.closest("label") ?? (element.id ? document.querySelector(`label[for="${element.id}"]`) : null);
        return `${element.tagName} ${(label ?? element).textContent?.trim()}`;
      });
    return { controls, text: document.body.innerText.replace(/\s+/g, " ") };
  });
}
