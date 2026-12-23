import type { Page } from "@playwright/test";

import { coveredBehind } from "./coveredBehind";
import { decodePictures } from "./decodePictures";
import { paintClip } from "./paintClip";
import { hideSvgContents, setStyle, showSvgContents } from "./svgStyle";

/** A fill or a stroke of an svg shape that can paint, marked in the page with data-pk-shape, and the CSS background. */
export type SvgPaint = { id: number; part: "fill" | "stroke"; colour: string; where: string; css: string };

/**
 * The backgrounds of the part (B-79), from 5 pictures of its clip: the page as it is, the part in black, in white and
 * transparent, and the svg with no contents. Each solid colour behind a painted pixel gives a measured background.
 * The listed background is the CSS background where the HTML or the svg itself is behind, else the measured colour.
 */
export async function paintBehind(page: Page, paint: SvgPaint) {
  const shape = page.locator(`[data-pk-shape="${paint.id}"]`);
  const clip = await paintClip(shape);
  if (clip.width < 1 || clip.height < 1) return [];
  const pictures: string[] = [];
  const shoot = async () => pictures.push((await page.screenshot({ clip, animations: "disabled" })).toString("base64"));
  // The first picture is the page as it is: a filter can change the colour that the browser paints (B-127).
  await shoot();
  const [value, priority] = await setStyle(shape, paint.part, "#000");
  let hidden: string[][] = [];
  try {
    await shoot();
    await setStyle(shape, paint.part, "#fff");
    await shoot();
    await setStyle(shape, paint.part, "transparent");
    await shoot();
    hidden = await hideSvgContents(shape);
    await shoot();
  } finally {
    await showSvgContents(shape, hidden);
    await setStyle(shape, paint.part, value, priority);
  }
  await page.evaluate(decodePictures, pictures);
  return page.evaluate(coveredBehind, paint.css);
}
