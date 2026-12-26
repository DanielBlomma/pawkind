import type { Page } from "@playwright/test";

type Frame = { images: number; tips: number; live: string | null };

declare global {
  interface Window {
    firstFrame?: Frame;
  }
}

/** Runs in the page: what the first frame after the next photo select shows. */
function watch() {
  function read() {
    const images = document.querySelectorAll("main .photo-preview img").length;
    const tips = document.querySelectorAll("main .photo-tips").length;
    window.firstFrame = { images, tips, live: document.querySelector('main form div[aria-live="polite"]')!.textContent };
  }
  document.addEventListener("change", () => requestAnimationFrame(read), { capture: true, once: true });
}

/** Call it before the photo select. Then firstFrame gives the frame. */
export const watchFrame = (page: Page) => page.evaluate(watch);

export async function firstFrame(page: Page) {
  await page.waitForFunction(() => window.firstFrame);
  return page.evaluate(() => window.firstFrame);
}
