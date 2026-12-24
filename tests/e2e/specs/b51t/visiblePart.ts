import type { clipEdges } from "./clipEdges";

/**
 * In the browser: the size of the part of the box that no ancestor cuts (B-165). Only an ancestor that clips an axis
 * cuts, at its clip edges (edges gives them). An inline box and a display: contents box do not clip. After an absolutely
 * positioned or fixed box, the next box that can cut is its offsetParent.
 */
export function visiblePart(box: DOMRect, from: Element | null, edges: typeof clipEdges) {
  let [left, top, right, bottom] = [box.left, box.top, box.right, box.bottom];
  for (let el = from; el; ) {
    const style = getComputedStyle(el);
    if (style.display !== "inline" && style.display !== "contents") {
      const [x1, y1, x2, y2] = edges(el, style);
      if (style.overflowX !== "visible") [left, right] = [Math.max(left, x1), Math.min(right, x2)];
      if (style.overflowY !== "visible") [top, bottom] = [Math.max(top, y1), Math.min(bottom, y2)];
    }
    el = /absolute|fixed/.test(style.position) ? (el as HTMLElement).offsetParent : el.parentElement;
  }
  return { width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}
