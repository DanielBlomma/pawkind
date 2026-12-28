import { expect, type Locator, type Page } from "@playwright/test";

import { pdfBytes } from "./pdfFile";

/** The shared steps of the 3-step campaign creation tests (B-12). */

export const pdf = { name: "estimate.pdf", mimeType: "application/pdf", buffer: pdfBytes() };

/** A real 400×300 PNG photo, drawn by the browser, so that the app can read it. */
export async function pngPhoto(page: Page) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 300;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#c08040";
    context.fillRect(0, 0, 400, 300);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  return { name: "bobby.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}

export const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((result, [key, value]) => result.replace(`{${key}}`, value), text);

/** A pattern for a text in an accessible description. formatMoney puts a no-break space after "RM". */
export const pattern = (value: string) => new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll(" ", "\\s"));

export async function expectLoaded(image: Locator) {
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
}
