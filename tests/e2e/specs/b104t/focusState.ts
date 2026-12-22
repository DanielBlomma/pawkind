/** In the browser: the focused element, its box, the visible area of it in the viewport and scrollY. */
export function focusState() {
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
  };
}

/** The alpha of a computed colour: rgb() is 1, rgba() gives its 4th value. */
export const alpha = (color: string) => Number(color.match(/rgba?\(([^)]+)\)/)?.[1].split(",")[3] ?? 1);
