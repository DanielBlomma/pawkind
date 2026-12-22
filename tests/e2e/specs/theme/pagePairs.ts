import type { PageHelpers } from "./pageHelpers";
import type { PaintHelpers } from "./paintHelpers";
import type { Kind, Pair } from "./pair";
import type { SvgPaint } from "./svgPaint";

/**
 * In the page, after installHelpers and installPaintHelpers: each visible text and border with its colour and the
 * colour of the first background behind it, and each svg fill and stroke that can paint (marked with data-pk-shape).
 */
export function pagePairs() {
  const { pkHelpers, pkPaints } = window as unknown as { pkHelpers: PageHelpers; pkPaints: PaintHelpers };
  const { background, name, textKind, value } = pkHelpers;
  const found: Pair[] = [];
  const paints: SvgPaint[] = [];
  const add = (kind: Kind, foreground: string, element: Element, behind: Element | null) =>
    found.push({ kind, foreground, background: background(behind), where: name(element) });
  for (const [id, element] of document.body.querySelectorAll("*").entries()) {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    if (style.visibility === "hidden" || element.closest("[aria-hidden=true]:not(svg)")) continue;
    if (element instanceof SVGGeometryElement) {
      element.setAttribute("data-pk-shape", `${id}`);
      for (const part of ["fill", "stroke"] as const) {
        const colour = pkPaints[part](element);
        const where = `${name(element.ownerSVGElement!)} ${element.tagName}`;
        if (colour) paints.push({ id, part, colour, where, css: background(element.ownerSVGElement) });
      }
      continue;
    }
    if (rect.width < 2 || rect.height < 2) continue;
    const kind = textKind(element, style);
    if (kind) add(kind, style.color, element, element);
    if (value(element)?.trim()) add("text", style.color, element, element);
    for (const colour of pkPaints.borders(style)) add("ui", colour, element, element.parentElement);
  }
  return { found, paints };
}
