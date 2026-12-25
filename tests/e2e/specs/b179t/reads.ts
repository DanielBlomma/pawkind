import type { Page } from "@playwright/test";

type Read = (file: ImageBitmapSource) => Promise<ImageBitmap>;

declare global {
  interface Window {
    /** The held photo reads, in the sequence of the selections. A call ends the read. */
    reads: (() => void)[];
  }
}

/** Runs in the page: each photo read waits until the test ends it. */
function waitForTest() {
  const real: Read = window.createImageBitmap.bind(window);
  window.reads = [];
  const wait = () => new Promise<void>((done) => window.reads.push(done));
  window.createImageBitmap = (async (file: ImageBitmapSource) => {
    await wait();
    return real(file);
  }) as typeof window.createImageBitmap;
}

/** Holds each photo read. Call it before the page opens. */
export const holdReads = (page: Page) => page.addInitScript(waitForTest);

/** Ends the read with this number (0 is the first), also when a later read ended before it. */
export const endRead = (page: Page, index: number) => page.evaluate((i) => window.reads[i](), index);
