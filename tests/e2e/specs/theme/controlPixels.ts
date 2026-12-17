import type { Locator, Page } from "@playwright/test";

export type Picture = { width: number; height: number; pixels: number[] };

/** The RGBA pixels of a picture of the control and pad px around it. The browser draws the native control. */
export async function controlPixels(page: Page, control: Locator, pad: number): Promise<Picture> {
  await control.scrollIntoViewIfNeeded();
  const box = (await control.boundingBox())!;
  const png = await page.screenshot({ clip: { x: box.x - pad, y: box.y - pad, width: box.width + 2 * pad, height: box.height + 2 * pad } });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const [width, height] = [image.width, image.height];
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    return { width, height, pixels: [...context.getImageData(0, 0, width, height).data] };
  }, png.toString("base64"));
}
