import type { Page } from "@playwright/test";

import { findOverlaps } from "./overlaps";

/** The horizontal scroll, the elements outside the page and the cut content, in the browser. */
function edges() {
  const width = document.documentElement.clientWidth;
  const all = [...document.body.querySelectorAll<HTMLElement>("*")];
  const name = (element: Element) => element.outerHTML.slice(0, 60);
  const outside = all
    .filter((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && (rect.left < -0.5 || rect.right > width + 0.5);
    })
    .map(name);
  // An element that cuts its content on one of the two axes. A visually hidden element of 1 px is not content.
  const cut = all
    .filter((element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (rect.width <= 1 && rect.height <= 1) return false;
      const x = style.overflowX !== "visible" && element.scrollWidth > element.clientWidth + 1;
      const y = style.overflowY !== "visible" && element.scrollHeight > element.clientHeight + 1;
      return x || y;
    })
    .map(name);
  return { scroll: document.documentElement.scrollWidth - width, outside, cut };
}

/** The faults of the reflow: horizontal scroll, elements outside the page, cut content and overlaps. */
export async function reflow(page: Page) {
  const { scroll, outside, cut } = await page.evaluate(edges);
  return { scroll, outside, cut, overlaps: await page.evaluate(findOverlaps) };
}
