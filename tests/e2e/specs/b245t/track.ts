import type { Locator, Page } from "@playwright/test";

/** One frame: the focus and the top of the expected element, the scroll, and the suggestions. */
export type Frame = { at: number; focused: boolean; top: number; scroll: number; items: string[]; inWindow: boolean };
/** One key or one change in a field. */
export type Key = { at: number; id: string; value: string };

declare global {
  interface Window {
    track: { element: Element; frames: Frame[]; keys: Key[] };
  }
}

/** Runs in the page: it writes down each drawn frame of the element, and each key, from now on. */
function record(element: Element) {
  const first = !window.track;
  window.track = { element, frames: [], keys: [] };
  if (!first) return;
  const seen = (text: Element) => {
    const { top, bottom, width } = text.getBoundingClientRect();
    return text.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && width > 0 && bottom > top && top >= 0 && bottom <= window.innerHeight;
  };
  document.addEventListener("input", ({ target }) => {
    const { id, value } = target as HTMLTextAreaElement;
    window.track.keys.push({ at: performance.now(), id, value });
  });
  const frame = () => {
    const { track } = window;
    const texts = [...document.querySelectorAll(".text-suggestions li p:first-child")];
    track.frames.push({
      at: performance.now(),
      focused: document.activeElement === track.element,
      top: track.element.getBoundingClientRect().top,
      scroll: window.scrollY,
      items: texts.map((text) => text.textContent),
      inWindow: texts.length > 0 && texts.every(seen),
    });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** Starts to write down the frames of this element, or starts again with an empty list. */
export const startTrack = (element: Locator) => element.evaluate(record);
export const readTrack = (page: Page) => page.evaluate(() => ({ frames: window.track.frames, keys: window.track.keys }));
