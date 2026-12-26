import { expect, type Page } from "@playwright/test";

const MB = 1024 * 1024;
type Type = "jpeg" | "png" | "webp";

/** A real photo file of this size in one colour. The browser of the test encodes it, so no large file is in git. */
export async function makePhoto(page: Page, type: Type, width: number, height: number) {
  const mimeType = `image/${type}`;
  const base64 = await page.evaluate(
    async ([mime, w, h]) => {
      const canvas = new OffscreenCanvas(w, h);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("No canvas");
      context.fillStyle = "#c47a2c";
      context.fillRect(0, 0, w, h);
      const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: mime })).arrayBuffer());
      let text = "";
      for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
      return btoa(text);
    },
    [mimeType, width, height] as const,
  );
  const buffer = Buffer.from(base64, "base64");
  expect(buffer.length, "the photo is not above 5 MB").toBeLessThan(5 * MB);
  return { name: `photo.${type}`, mimeType, buffer };
}

/** One photo above the pixel limit of each format, with the detail of the API (services/api/app/photos/clean.py). */
export const tooManyPixels = [
  { type: "jpeg", width: 5001, height: 5000, limit: "JPEG is 25" },
  { type: "png", width: 7001, height: 5000, limit: "PNG is 35" },
  { type: "webp", width: 4001, height: 3250, limit: "WebP is 13" },
] as const;
