/** In the browser: the focused element, its box, the visible area of it in the viewport and scrollY. */
export function focusState() {
  // The alpha (0 to 255) of a CSS colour, drawn on a 1 px canvas, so each colour syntax counts.
  const alpha = (color: string) => {
    const context = document.createElement("canvas").getContext("2d")!;
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    return context.getImageData(0, 0, 1, 1).data[3];
  };
  const element = document.activeElement as HTMLElement;
  const { top, left, right, bottom } = element.getBoundingClientRect();
  const width = Math.min(right, innerWidth) - Math.max(left, 0);
  const height = Math.min(bottom, innerHeight) - Math.max(top, 0);
  const style = getComputedStyle(element);
  return {
    tag: element.tagName,
    id: element.id,
    footer: !!element.closest("footer"),
    top: Math.round(top),
    left: Math.round(left),
    area: Math.max(width, 0) * Math.max(height, 0),
    visible: element.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
    scrollY: scrollY,
    focusVisible: element.matches(":focus-visible"),
    outline: [style.outlineStyle, style.outlineWidth, style.outlineColor],
    outlineAlpha: alpha(style.outlineColor),
  };
}
