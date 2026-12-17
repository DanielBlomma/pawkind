/**
 * K5: runs in the page on the focused control. The outline style, the width, and the WCAG contrast of the outline
 * colour against the surface behind it (the first parent with a background colour). A transparent outline gives 1.
 */
export function focusOutline(element: Element) {
  const rgba = (text: string) => (text.match(/[\d.]+/g) ?? []).map(Number).concat(1).slice(0, 4);
  const luminance = (rgb: number[]) => {
    const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  let surface = [255, 255, 255, 1];
  for (let node = element.parentElement; node; node = node.parentElement) {
    const color = rgba(getComputedStyle(node).backgroundColor);
    if (color[3] > 0) {
      surface = color;
      break;
    }
  }
  const style = getComputedStyle(element);
  const outline = rgba(style.outlineColor);
  // A colour with alpha shows as a mix with the surface.
  const shown = outline.slice(0, 3).map((v, i) => v * outline[3] + surface[i] * (1 - outline[3]));
  const [light, dark] = [luminance(shown), luminance(surface.slice(0, 3))].sort((a, b) => b - a);
  return { style: style.outlineStyle, width: parseFloat(style.outlineWidth), ratio: (light + 0.05) / (dark + 0.05) };
}
