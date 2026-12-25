import type { Page } from "@playwright/test";

export type Picture = { width: number; height: number; data: number[] };

/** B-168 K2: the RGBA pixels of a PNG picture, decoded with a canvas in a blank page (no new dependency). */
export function decode(decoder: Page, png: string): Promise<Picture> {
  return decoder.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
    context.drawImage(image, 0, 0);
    return { width: image.width, height: image.height, data: [...context.getImageData(0, 0, image.width, image.height).data] };
  }, png);
}

/** Sets or removes outline-style none on the control with the focus, for the picture without the outline. */
const hide = (page: Page, on: boolean) =>
  page.evaluate((on) => {
    const style = (document.activeElement as HTMLElement).style;
    if (on) style.setProperty("outline-style", "none", "important");
    else style.removeProperty("outline-style");
  }, on);

/** PNG pictures (base64) of the area clip, with the focus outline and without it, at the same scroll position. */
export async function pictures(page: Page, clip: { x: number; y: number; width: number; height: number }) {
  const on = (await page.screenshot({ clip, animations: "disabled" })).toString("base64");
  await hide(page, true);
  const off = (await page.screenshot({ clip, animations: "disabled" })).toString("base64");
  await hide(page, false);
  return { on, off };
}
