/**
 * The focus ring of the focused element, run in the page. A fault is no opaque outline of 2 CSS px or more, or a
 * contrast under 3:1 against the first opaque background behind it. Gives the faults (empty when the ring is good).
 */
export function ringFaults() {
  const e = document.activeElement as HTMLElement;
  const style = getComputedStyle(e);
  const rgba = (color: string) => {
    const n = (color.match(/[\d.]+/g) ?? []).map(Number);
    const scale = color.startsWith("color(") ? 255 : 1;
    return [n[0] * scale, n[1] * scale, n[2] * scale, n.length > 3 ? n[3] : 1];
  };
  const light = (c: number[]) => {
    const [r, g, b] = c.slice(0, 3).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
  };
  const faults: string[] = [];
  const width = style.outlineStyle === "none" ? 0 : parseFloat(style.outlineWidth);
  const ring = rgba(style.outlineColor);
  if (width < 2 || ring[3] < 1) faults.push(`outline ${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`);
  let back = [255, 255, 255, 1];
  for (let a = e.parentElement; a; a = a.parentElement) {
    const c = rgba(getComputedStyle(a).backgroundColor);
    if (c[3] === 1) {
      back = c;
      break;
    }
  }
  const ratio = Math.max(light(ring), light(back)) / Math.min(light(ring), light(back));
  if (ratio < 3) faults.push(`contrast ${ratio.toFixed(2)}`);
  return faults;
}
