import type { Page } from "@playwright/test";

import { focusOf } from "../theme/focus";
import { decode, pictures } from "./decode";
import type { Shape } from "./geometry";
import { stroke } from "./stroke";

/** The shape of the control with the focus and of its outline, where Tab left the page. */
const shapeOf = (page: Page) =>
  page.evaluate((): Shape => {
    const r = document.activeElement?.getBoundingClientRect() ?? new DOMRect();
    const s = getComputedStyle(document.activeElement ?? document.body);
    const radius = s.borderTopLeftRadius.endsWith("%") ? Infinity : parseFloat(s.borderTopLeftRadius);
    const [offset, width] = [parseFloat(s.outlineOffset), parseFloat(s.outlineWidth)];
    return { x: r.x, y: r.y, w: r.width, h: r.height, r: Math.min(radius, r.width / 2, r.height / 2), offset, width };
  });

/**
 * B-168 K2: measures the focus outline of the control with the focus on its real pixels: a picture with the outline
 * and one without it, 24 px around the control, inside the window. Returns null when the body has the focus.
 */
export async function measure(page: Page, decoder: Page) {
  const focus = await focusOf(page);
  if (!focus) return null;
  const s = await shapeOf(page);
  const view = page.viewportSize() ?? { width: 0, height: 0 };
  const [x, y] = [Math.max(0, Math.floor(s.x - 24)), Math.max(0, Math.floor(s.y - 24))];
  const width = Math.min(view.width, Math.ceil(s.x + s.w + 24)) - x;
  const clip = { x, y, width, height: Math.min(view.height, Math.ceil(s.y + s.h + 24)) - y };
  const { on, off } = await pictures(page, clip);
  const colour = (focus.colour.match(/[\d.]+/g) ?? []).map(Number);
  const { worst, gap, bad } = stroke(await decode(decoder, on), await decode(decoder, off), s, colour, x, y);
  return { name: focus.name, style: focus.style, css: focus.width, worst, gap, on, off, bad };
}
