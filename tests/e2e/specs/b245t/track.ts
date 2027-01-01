import type { Page } from "@playwright/test";

/** One frame of the page: the time, the element with the focus and its top in the window, the scroll, and the suggestions. */
export type Frame = { at: number; id: string; top: number; scroll: number; items: string[]; inWindow: boolean };
/** One key or one change in a field. */
export type Key = { at: number; id: string; value: string };

declare global {
  interface Window {
    track: { frames: Frame[]; keys: Key[] };
  }
}

/** Runs in the page: it writes down each drawn frame and each key from now on. */
function record() {
  const track: Window["track"] = { frames: [], keys: [] };
  const first = !window.track;
  window.track = track;
  if (!first) return;
  const seen = (element: Element) => {
    const { top, bottom, width } = element.getBoundingClientRect();
    return element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && width > 0 && bottom > top && top >= 0 && bottom <= window.innerHeight;
  };
  document.addEventListener("input", ({ target }) => {
    const { id, value } = target as HTMLTextAreaElement;
    window.track.keys.push({ at: performance.now(), id, value });
  });
  const frame = () => {
    const texts = [...document.querySelectorAll(".text-suggestions li p:first-child")];
    const active = document.activeElement!;
    window.track.frames.push({
      at: performance.now(),
      id: active.id || active.tagName,
      top: active.getBoundingClientRect().top,
      scroll: window.scrollY,
      items: texts.map((text) => text.textContent),
      inWindow: texts.length > 0 && texts.every(seen),
    });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** Starts to write down the frames, or starts again with an empty list. */
export const startTrack = (page: Page) => page.evaluate(record);
export const readTrack = (page: Page) => page.evaluate(() => window.track);
