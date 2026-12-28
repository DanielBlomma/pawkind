import { expect, type Page } from "@playwright/test";

import type { File } from "../b156/steps";
import { pdfBytes } from "../pdfFile";

/** A PDF whose name has script text. */
export const scriptPdf = (): File => ({
  name: `<img src=x onerror=alert(1)> ${Date.now()}.pdf`,
  mimeType: "application/pdf",
  buffer: pdfBytes(`evidence of the tester ${Date.now()}`),
});

/** A PNG of 60 x 40 pixels, where each pixel has a different colour. */
export async function patternPng(page: Page): Promise<File> {
  const url = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 60, height: 40 });
    const context = canvas.getContext("2d")!;
    const image = context.createImageData(60, 40);
    for (let i = 0; i < 2400; i++) image.data.set([i % 60, Math.floor(i / 60) * 6, (i * 7) % 256, 255], i * 4);
    context.putImageData(image, 0, 0);
    return canvas.toDataURL("image/png");
  });
  return { name: "receipt.png", mimeType: "image/png", buffer: Buffer.from(url.split(",")[1], "base64") };
}

/** The size and the pixels of an image. */
function pixels(page: Page, file: Buffer) {
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    return [image.width, image.height, ...context.getImageData(0, 0, image.width, image.height).data];
  }, file.toString("base64"));
}

/** A PDF has the same bytes. The API encodes a photo again (B-23), so a photo has the same pixels. */
export async function expectSameFile(page: Page, got: Buffer, file: File) {
  if (file.mimeType === "application/pdf") expect(got.equals(file.buffer)).toBe(true);
  else expect(await pixels(page, got)).toEqual(await pixels(page, file.buffer));
}
