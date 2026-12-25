/**
 * In the browser: the clip edges [left, top, right, bottom] of the element, as the browser draws them (B-165). The
 * edges are the inner edges of the border. On an axis with overflow: clip, overflow-clip-margin moves them. The scale of
 * a transform changes the edges.
 */
export function clipEdges(el: Element, style: CSSStyleDeclaration) {
  const rect = el.getBoundingClientRect();
  const sx = rect.width / ((el as HTMLElement).offsetWidth || rect.width || 1);
  const sy = rect.height / ((el as HTMLElement).offsetHeight || rect.height || 1);
  const [x, y] = [rect.left + el.clientLeft * sx, rect.top + el.clientTop * sy];
  const edges = [x, y, x + el.clientWidth * sx, y + el.clientHeight * sy];
  const margin = style.overflowClipMargin;
  const length = Number(/(-?[\d.]+)px/.exec(margin)?.[1] ?? 0);
  const kind = /(content|border)-box/.exec(margin)?.[1];
  const sides = ["left", "top", "right", "bottom"];
  const scale = [sx, sy, sx, sy];
  const grow = sides.map((side, index) => {
    const border = kind === "border" ? parseFloat(style.getPropertyValue(`border-${side}-width`)) : 0;
    const padding = kind === "content" ? parseFloat(style.getPropertyValue(`padding-${side}`)) : 0;
    return (length + border - padding) * scale[index];
  });
  const clip = [style.overflowX, style.overflowY, style.overflowX, style.overflowY].map((value) => value === "clip");
  return edges.map((edge, index) => {
    const outward = index < 2 ? -1 : 1;
    return clip[index] ? edge + outward * grow[index] : edge;
  });
}
