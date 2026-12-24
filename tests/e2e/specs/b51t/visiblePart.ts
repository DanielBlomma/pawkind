/**
 * In the browser: the size of the part of the box that no ancestor cuts. Only an ancestor that clips an axis cuts, at
 * its inner edges. An inline box does not clip. An absolutely positioned box skips the ancestors up to its containing
 * block (B-165). The scale of a transform changes the inner edges, as the browser draws them.
 */
export function visiblePart(box: DOMRect, from: Element | null) {
  let [left, top, right, bottom] = [box.left, box.top, box.right, box.bottom];
  let position = "static";
  for (let el = from; el; el = el.parentElement) {
    const style = getComputedStyle(el);
    const fixed = position === "fixed" || (position === "absolute" && style.position === "static");
    if (fixed && style.transform === "none") continue;
    position = style.position;
    if (style.display === "inline") continue;
    const rect = el.getBoundingClientRect();
    const sx = rect.width / ((el as HTMLElement).offsetWidth || rect.width || 1);
    const sy = rect.height / ((el as HTMLElement).offsetHeight || rect.height || 1);
    const [x, y] = [rect.left + el.clientLeft * sx, rect.top + el.clientTop * sy];
    if (style.overflowX !== "visible") [left, right] = [Math.max(left, x), Math.min(right, x + el.clientWidth * sx)];
    if (style.overflowY !== "visible") [top, bottom] = [Math.max(top, y), Math.min(bottom, y + el.clientHeight * sy)];
  }
  return { width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}
