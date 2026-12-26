import type { Page } from "@playwright/test";

declare global {
  interface Window {
    /** Ends the wait of the oldest photo read. */
    endRead: () => void;
  }
}

/** Runs in the page: each photo read waits until endRead. */
function waitForEnd() {
  const real = window.createImageBitmap.bind(window) as (file: ImageBitmapSource) => Promise<ImageBitmap>;
  const waits: (() => void)[] = [];
  window.endRead = () => waits.shift()?.();
  window.createImageBitmap = async (file: ImageBitmapSource) => {
    await new Promise<void>((done) => waits.push(done));
    return real(file);
  };
}

/** Holds each photo read of the page, so the test sees the busy state. Call it before the page opens. */
export const holdReads = (page: Page) => page.addInitScript(waitForEnd);

export const endRead = (page: Page) => page.evaluate(() => window.endRead());
