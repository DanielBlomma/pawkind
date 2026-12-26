import type { Locator, Page } from "@playwright/test";

/** The space around the bar in the picture, in CSS px. The text above the bar is 8 px away. */
const around = 6;

/** The pixels of the bar and of the card around it, as [r, g, b], and the box of the bar in the picture. */
export type Drawn = { rows: number[][][]; left: number; right: number; top: number; bottom: number };

/** A picture of the bar with the card on each side of it, as a user sees it. */
export async function drawn(page: Page, bar: Locator): Promise<Drawn> {
  await bar.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  const box = (await bar.boundingBox())!;
  const [x, y] = [Math.floor(box.x) - around, Math.floor(box.y) - around];
  const clip = { x, y, width: Math.ceil(box.width) + 2 * around + 1, height: Math.ceil(box.height) + 2 * around + 1 };
  const png = (await page.screenshot({ clip, animations: "disabled" })).toString("base64");
  const { data, width } = await page.evaluate(async (source) => {
    const bytes = Uint8Array.from(atob(source), (char) => char.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
    context.drawImage(image, 0, 0);
    return { data: [...context.getImageData(0, 0, image.width, image.height).data], width: image.width };
  }, png);
  const pixels = Array.from({ length: data.length / 4 }, (_, i) => data.slice(i * 4, i * 4 + 3));
  const rows = Array.from({ length: pixels.length / width }, (_, y) => pixels.slice(y * width, (y + 1) * width));
  return { rows, left: box.x - x, right: box.x - x + box.width, top: box.y - y, bottom: box.y - y + box.height };
}

export const hex = (pixel: number[]) => `#${Buffer.from(pixel).toString("hex").toUpperCase()}`;

/** The colours of the pixels, each colour one time. */
export const each = (pixels: number[][]) => [...new Set(pixels.map(hex))];
