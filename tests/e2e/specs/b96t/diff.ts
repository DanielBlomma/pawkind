import type { Page } from "@playwright/test";

/**
 * The part of the pixels that are different in two PNG pictures, with no colour tolerance (each change counts, as
 * threshold 0 of the picture test). A pixel that only one picture has (a different size) also counts.
 */
export async function diffRatio(page: Page, a: Buffer, b: Buffer) {
  await page.goto("about:blank");
  return page.evaluate(async (pngs) => {
    const bitmaps: ImageBitmap[] = [];
    for (const png of pngs) bitmaps.push(await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()));
    const width = Math.max(...bitmaps.map((bitmap) => bitmap.width));
    const height = Math.max(...bitmaps.map((bitmap) => bitmap.height));
    const [one, two] = bitmaps.map((bitmap) => {
      const canvas = new OffscreenCanvas(width, height);
      const context = canvas.getContext("2d")!;
      context.drawImage(bitmap, 0, 0);
      return context.getImageData(0, 0, width, height).data;
    });
    let different = 0;
    for (let i = 0; i < one.length; i += 4) {
      if (one[i] !== two[i] || one[i + 1] !== two[i + 1] || one[i + 2] !== two[i + 2] || one[i + 3] !== two[i + 3]) different++;
    }
    return different / (width * height);
  }, [a.toString("base64"), b.toString("base64")]);
}
