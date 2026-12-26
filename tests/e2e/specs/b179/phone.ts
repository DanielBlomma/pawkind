import type { Page } from "@playwright/test";

/** Runs in the page: a 4000×3000 JPEG with noise, as base64. */
function drawNoise() {
  const canvas = Object.assign(document.createElement("canvas"), { width: 4000, height: 3000 });
  const context = canvas.getContext("2d")!;
  const tile = new ImageData(500, 500);
  for (let i = 0; i < tile.data.length; i++) tile.data[i] = i % 4 === 3 ? 255 : 100 + Math.random() * 60;
  for (let i = 0; i < 48; i++) context.putImageData(tile, (i % 8) * 500, Math.floor(i / 8) * 500);
  return canvas.toDataURL("image/jpeg", 0.9).split(",")[1];
}

/** A 12-megapixel JPEG of 3 MB or more, the size of a normal phone photo. */
export async function phonePhoto(page: Page) {
  return { name: "phone.jpg", mimeType: "image/jpeg", buffer: Buffer.from(await page.evaluate(drawNoise), "base64") };
}
