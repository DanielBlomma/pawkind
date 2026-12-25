import type { Page } from "@playwright/test";

type Names = { busy: string; preview: string };
type Clock = { start: number; busy: number; end: number };

declare global {
  interface Window {
    clock: Clock;
  }
}

/** Runs in the page: from the change event of the file input to the first frame with the decoded photo and the tips. */
function watch({ busy, preview }: Names) {
  const clock = (window.clock = { start: 0, busy: 0, end: 0 });
  const seen = (element?: Element | null) => Boolean(element?.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
  function frame() {
    const image = document.querySelector<HTMLImageElement>(`main img[alt="${preview}"]`);
    const tips = [...document.querySelectorAll("main .photo-tips li")];
    const text = [...document.querySelectorAll("main p")].find((p) => p.textContent === busy);
    if (seen(text)) clock.busy += 1;
    const done = image?.complete && image.naturalWidth > 0 && tips.length === 3 && [image, ...tips].every(seen);
    if (done) clock.end = performance.now();
    else requestAnimationFrame(frame);
  }
  function start() {
    clock.start = performance.now();
    requestAnimationFrame(frame);
  }
  document.addEventListener("change", start, { capture: true, once: true });
}

/** Starts the clock at the next photo select. */
export const startClock = (page: Page, names: Names) => page.evaluate(watch, names);

/** The milliseconds from the photo select to the tips, and the count of frames with the busy text. */
export async function readClock(page: Page) {
  await page.waitForFunction(() => window.clock.end > 0, undefined, { timeout: 15_000 });
  return page.evaluate(() => ({ ms: Math.round(window.clock.end - window.clock.start), busyFrames: window.clock.busy }));
}
