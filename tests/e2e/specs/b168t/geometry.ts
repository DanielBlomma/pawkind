import type { Page } from "@playwright/test";

/** The border box of the control with the focus (CSS px of the window), its corner radius and its outline. */
export type Shape = { x: number; y: number; w: number; h: number; r: number; offset: number; width: number };

/** The shape of the control with the focus and of its outline, where Tab left the page. */
export const shapeOf = (page: Page) =>
  page.evaluate((): Shape => {
    const r = document.activeElement?.getBoundingClientRect() ?? new DOMRect();
    const s = getComputedStyle(document.activeElement ?? document.body);
    const radius = s.borderTopLeftRadius.endsWith("%") ? Infinity : parseFloat(s.borderTopLeftRadius);
    const [offset, width] = [parseFloat(s.outlineOffset), parseFloat(s.outlineWidth)];
    return { x: r.x, y: r.y, w: r.width, h: r.height, r: Math.min(radius, r.width / 2, r.height / 2), offset, width };
  });
