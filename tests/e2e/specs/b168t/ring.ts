import { expect, type Page } from "@playwright/test";

import { focusOf } from "../theme/focus";
import { pictures } from "./decode";
import { worstRay } from "./rays";

/**
 * B-168 K2: measures the focus outline of the control with the focus on its real pixels, at the same scroll position:
 * a picture with the outline and one without it. Returns the name, or null when the body has the focus.
 */
export async function check(page: Page, decoder: Page) {
  const focus = await focusOf(page);
  if (!focus) return null;
  const box = await page.evaluate(() => {
    const element = document.activeElement as HTMLElement;
    element.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    const r = element.getBoundingClientRect();
    const s = getComputedStyle(element);
    return { x: r.x, y: r.y, w: r.width, h: r.height, out: parseFloat(s.outlineOffset) + parseFloat(s.outlineWidth) + 4 };
  });
  const view = page.viewportSize() ?? { width: 0, height: 0 };
  const [x, y] = [Math.max(0, box.x - box.out), Math.max(0, box.y - box.out)];
  const width = Math.min(view.width, box.x + box.w + box.out) - x;
  const clip = { x, y, width, height: Math.min(view.height, box.y + box.h + box.out) - y };
  const [on, off] = await pictures(page, decoder, clip);
  const contrast = worstRay(on, off, box.x + box.w / 2 - x, box.y + box.h / 2 - y);
  expect.soft(focus.style, focus.name).not.toBe("none");
  expect.soft(focus.width, focus.name).toBeGreaterThanOrEqual(2);
  expect.soft(contrast, `${focus.name}: 2 adjacent pixels at 3:1 on each ray`).toBeGreaterThanOrEqual(3);
  return focus.name;
}
