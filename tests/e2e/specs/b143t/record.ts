import type { Page } from "@playwright/test";

/** One text that the app draws in a share image. y is the baseline. */
export type Drawn = { text: string; x: number; y: number; width: number; font: string };
type Record = { texts: Drawn[]; blob: Blob };

/** Runs in the page: keeps the texts of each canvas, and each JPEG that the app makes from it. */
function recorder() {
  const images: Record[] = [];
  Object.assign(window, { shareImages: images });
  const texts = new WeakMap<HTMLCanvasElement, Drawn[]>();
  const { fillText } = CanvasRenderingContext2D.prototype;
  const { toBlob } = HTMLCanvasElement.prototype;
  CanvasRenderingContext2D.prototype.fillText = function (text, x, y) {
    const list = texts.get(this.canvas) ?? [];
    texts.set(this.canvas, [...list, { text, x, y, width: this.measureText(text).width, font: this.font }]);
    fillText.call(this, text, x, y);
  };
  HTMLCanvasElement.prototype.toBlob = function (done, ...rest) {
    const keep = (blob: Blob | null) => {
      if (blob) images.push({ texts: texts.get(this) ?? [], blob });
      done(blob);
    };
    toBlob.call(this, keep, ...rest);
  };
}

/** Records the share images of the app from the next page load. The app itself does not change. */
export const record = (page: Page) => page.addInitScript(recorder);

/** The texts of the image with exactly these bytes: the texts that the app drew in the downloaded file. */
export function textsOf(page: Page, file: Buffer): Promise<Drawn[]> {
  return page.evaluate(async (wanted) => {
    const { shareImages } = window as unknown as { shareImages: Record[] };
    for (const { texts, blob } of shareImages) {
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (bytes.length === wanted.length && bytes.every((byte, index) => byte === wanted[index])) return texts;
    }
    throw new Error("The app made no image with these bytes");
  }, [...file]);
}
