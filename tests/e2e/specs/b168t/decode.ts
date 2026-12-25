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

/** Sets a style on the control with the focus (!important), or removes it when value is empty. */
const paint = (page: Page, property: string, value: string) =>
  page.evaluate(([property, value]) => {
    const style = (document.activeElement as HTMLElement).style;
    if (value) style.setProperty(property, value, "important");
    else style.removeProperty(property);
  }, [property, value]);

/**
 * PNG pictures (base64) of the area clip at the same scroll position: with the focus outline, with the outline in an
 * opaque reference colour (magenta, to find the pixels that edge smoothing only partly covers), and with no outline.
 */
export async function pictures(page: Page, clip: { x: number; y: number; width: number; height: number }) {
  const shot = async () => (await page.screenshot({ clip, animations: "disabled" })).toString("base64");
  const on = await shot();
  await paint(page, "outline-color", "rgb(255, 0, 255)");
  const ref = await shot();
  await paint(page, "outline-color", "");
  await paint(page, "outline-style", "none");
  const off = await shot();
  await paint(page, "outline-style", "");
  return { on, ref, off };
}
