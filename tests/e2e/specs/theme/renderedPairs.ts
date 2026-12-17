import type { Page } from "@playwright/test";

import { installHelpers, type PageHelpers } from "./pageHelpers";

type Kind = "text" | "large-text" | "ui";

/** Each visible text, icon and border with its colour and the colour of the first background behind it. */
export async function renderedPairs(page: Page) {
  await installHelpers(page);
  return page.evaluate(() => {
    const { background, name, value } = (window as unknown as { pkHelpers: PageHelpers }).pkHelpers;
    const found: { kind: Kind; foreground: string; background: string; where: string }[] = [];
    const add = (kind: Kind, foreground: string, element: Element, behind: Element | null) =>
      found.push({ kind, foreground, background: background(behind), where: name(element) });
    for (const element of document.body.querySelectorAll("*")) {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2 || style.visibility === "hidden" || element.closest("[aria-hidden=true]:not(svg)")) continue;
      if ([...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())) {
        const size = parseFloat(style.fontSize);
        const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
        add(large ? "large-text" : "text", style.color, element, element);
      }
      if (value(element)?.trim()) add("text", style.color, element, element);
      if (element.tagName === "svg") add("ui", style.color, element, element);
      for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
        if (parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== "none") {
          add("ui", style[`border${side}Color`], element, element.parentElement);
        }
      }
    }
    return found;
  });
}
