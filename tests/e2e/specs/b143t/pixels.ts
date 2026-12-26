import type { Page } from "@playwright/test";

import type { Drawn } from "./record";

/** The RGBA pixels of a picture. */
export type Picture = { width: number; height: number; data: Buffer };
type Input = { jpeg?: string; texts: Drawn[]; photo: string; height: number; area: number[] };

/** Runs in the page: decodes the file, or paints the picture that the file must be. Gives the pixels in base64. */
async function pixels({ jpeg, texts, photo, height, area: [top, tall] }: Input) {
  const image = Object.assign(new Image(), { src: jpeg ?? photo });
  await image.decode();
  const [w, h] = [image.naturalWidth, image.naturalHeight];
  const canvas = Object.assign(document.createElement("canvas"), { width: jpeg ? w : 1080, height: jpeg ? h : height });
  const context = canvas.getContext("2d")!;
  if (jpeg) context.drawImage(image, 0, 0);
  else {
    // The photo fills its area with one scale, on cream. All else is black.
    const scale = Math.max(1080 / w, tall / h);
    context.fillStyle = "#f5efe3";
    context.fillRect(0, 0, 1080, height);
    context.drawImage(image, 540 - (w * scale) / 2, top + tall / 2 - (h * scale) / 2, w * scale, h * scale);
    context.fillStyle = "#000";
    context.fillRect(0, 0, 1080, top);
    context.fillRect(0, top + tall, 1080, height);
    context.fillStyle = "#f5efe3";
    for (const { text, x, y, font } of texts) Object.assign(context, { font }).fillText(text, x, y);
  }
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const text = [];
  for (let at = 0; at < data.length; at += 0x8000) text.push(String.fromCharCode(...data.subarray(at, at + 0x8000)));
  return { width: canvas.width, height: canvas.height, data: btoa(text.join("")) };
}

/** The pixels of the picture in the browser (no new dependency). */
export async function read(page: Page, input: Input): Promise<Picture> {
  const { data, ...size } = await page.evaluate(pixels, input);
  return { ...size, data: Buffer.from(data, "base64") };
}
