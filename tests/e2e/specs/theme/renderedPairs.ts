import type { Page } from "@playwright/test";

import { installHelpers, type PageHelpers } from "./pageHelpers";
import { installPaintHelpers, type PaintHelpers } from "./paintHelpers";
import { installShapeBehind } from "./shapeBehind";
import { installShapePairs, type ShapePairs } from "./shapePairs";

type Kind = "text" | "large-text" | "ui";
type Helpers = { pkHelpers: PageHelpers; pkPaints: PaintHelpers; pkShapes: ShapePairs };

/** Each visible text, svg paint and border, with its colour and the colour that the browser paints behind it. */
export async function renderedPairs(page: Page) {
  for (const install of [installHelpers, installPaintHelpers, installShapeBehind, installShapePairs]) await install(page);
  return page.evaluate(() => {
    const { pkHelpers, pkPaints, pkShapes } = window as unknown as Helpers;
    const { background, name, textKind, value } = pkHelpers;
    const found: { kind: Kind; foreground: string; background: string; where: string }[] = [];
    const add = (kind: Kind, foreground: string, element: Element, behind: string) =>
      found.push({ kind, foreground, background: behind, where: name(element) });
    for (const element of document.body.querySelectorAll("*")) {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (style.visibility === "hidden" || element.closest("[aria-hidden=true]:not(svg)")) continue;
      if (element instanceof SVGGeometryElement) {
        for (const [paint, behind] of pkShapes(element)) add("ui", paint, element, behind);
        continue;
      }
      if (rect.width < 2 || rect.height < 2) continue;
      const kind = textKind(element, style);
      if (kind) add(kind, style.color, element, background(element));
      if (value(element)?.trim()) add("text", style.color, element, background(element));
      for (const colour of pkPaints.borders(style)) add("ui", colour, element, background(element.parentElement));
    }
    return found;
  });
}
