import type { Page } from "@playwright/test";

/** Runs in the page: a JPEG with noise, as base64. The noise gives the file the size of a real phone photo. */
function drawNoise([width, height]: [number, number]) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const context = canvas.getContext("2d")!;
  const tile = new ImageData(500, 500);
  for (let i = 0; i < tile.data.length; i++) tile.data[i] = i % 4 === 3 ? 255 : 100 + Math.random() * 60;
  for (let x = 0; x < width; x += 500) for (let y = 0; y < height; y += 500) context.putImageData(tile, x, y);
  return canvas.toDataURL("image/jpeg", 0.9).split(",")[1];
}

/** A JPEG photo of a phone with this size in pixels. */
export async function phonePhoto(page: Page, width: number, height: number) {
  const base64 = await page.evaluate(drawNoise, [width, height] as [number, number]);
  return { name: "phone.jpg", mimeType: "image/jpeg", buffer: Buffer.from(base64, "base64") };
}
