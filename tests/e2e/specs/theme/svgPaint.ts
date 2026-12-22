import type { Page } from "@playwright/test";

import { coveredBehind } from "./coveredBehind";

/** A fill or a stroke of an svg shape that can paint, marked in the page with data-pk-shape. */
export type SvgPaint = { id: number; part: "fill" | "stroke"; colour: string; where: string };

/** The page picture as base64 PNG, with the part of the shape in a paint, for example "#000" or "transparent". */
async function picture(page: Page, paint: SvgPaint, colour: string) {
  await page.locator(`[data-pk-shape="${paint.id}"]`).evaluate((shape: SVGElement, [part, value]) => {
    shape.style.setProperty(part, value, "important");
  }, [paint.part, colour]);
  return (await page.screenshot({ animations: "disabled" })).toString("base64");
}

/**
 * The colours that the browser really paints behind the part (B-79): one for each solid colour behind the pixels that
 * the part paints. The part paints a pixel when the pictures with the part in black and in white differ there.
 * A part that paints no pixel gives no colour. The viewport picture also has the paint outside the box of the svg.
 */
export async function paintBehind(page: Page, paint: SvgPaint): Promise<string[]> {
  const shape = page.locator(`[data-pk-shape="${paint.id}"]`);
  const before = await shape.evaluate((element: SVGElement, part) => {
    element.scrollIntoView({ block: "center", inline: "center" });
    return [element.style.getPropertyValue(part), element.style.getPropertyPriority(part)];
  }, paint.part);
  try {
    const pictures = [await picture(page, paint, "#000"), await picture(page, paint, "#fff"), await picture(page, paint, "transparent")];
    return await page.evaluate(coveredBehind, pictures);
  } finally {
    await shape.evaluate((element: SVGElement, [part, value, priority]) => {
      element.style.setProperty(part, value, priority);
    }, [paint.part, ...before]);
  }
}
