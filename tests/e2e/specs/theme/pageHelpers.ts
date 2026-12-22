import type { Page } from "@playwright/test";

/** The helpers that renderedPairs uses in the page. */
export type PageHelpers = {
  background: (start: Element | null) => string;
  name: (element: Element) => string;
  textKind: (element: Element, style: CSSStyleDeclaration) => "text" | "large-text" | "";
  value: (element: Element) => string | undefined;
};

/** Puts the helpers into the page as window.pkHelpers. Call it again after each navigation. */
export function installHelpers(page: Page) {
  return page.evaluate(() => {
    const helpers: PageHelpers = {
      // The colour of the first background behind the element.
      background: (start) => {
        for (let element = start; element; element = element.parentElement) {
          const colour = getComputedStyle(element).backgroundColor;
          if (colour !== "rgba(0, 0, 0, 0)") return colour;
        }
        return getComputedStyle(document.documentElement).backgroundColor;
      },
      name: (element) =>
        `${element.tagName.toLowerCase()}.${element.getAttribute("class") ?? ""} "${element.textContent?.trim().slice(0, 30)}"`,
      // The kind of the own text of the element, or "".
      textKind: (element, style) => {
        let text = false;
        for (const node of element.childNodes) text ||= node.nodeType === Node.TEXT_NODE && !!node.textContent?.trim();
        const size = parseFloat(style.fontSize);
        const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
        return text ? (large ? "large-text" : "text") : "";
      },
      // The value of a text field and the selected option of a select are text too.
      value: (element) =>
        element instanceof HTMLInputElement && !["checkbox", "radio", "hidden"].includes(element.type)
          ? element.value
          : element instanceof HTMLSelectElement
            ? element.selectedOptions[0]?.text
            : "",
    };
    Object.assign(window, { pkHelpers: helpers });
  });
}
