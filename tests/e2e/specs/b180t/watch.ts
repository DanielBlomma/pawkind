import { expect, type Page } from "@playwright/test";

type Watch = { last: number; ready: number };

declare global {
  interface Window {
    panel: Watch;
  }
}

/** Runs in the page: the time of the last key, and of the first later frame that draws exactly this group. */
function watch(group: string[]) {
  window.panel = { last: 0, ready: 0 };
  const drawn = (element: Element) => {
    const { width, height } = element.getBoundingClientRect();
    return element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && width > 0 && height > 0;
  };
  document.addEventListener("input", () => Object.assign(window.panel, { last: performance.now(), ready: 0 }));
  function frame() {
    const items = [...document.querySelectorAll("main form .text-suggestions li")].filter(drawn);
    const shown = items.map((item) => item.querySelector("p")!).filter(drawn);
    const same = JSON.stringify(shown.map((text) => text.textContent)) === JSON.stringify(group);
    if (window.panel.last && !window.panel.ready && same) window.panel.ready = performance.now();
    requestAnimationFrame(frame);
  }
  frame();
}

export const watchPanel = (page: Page, group: string[]) => page.evaluate(watch, group);

/** The group shows in five seconds after the last key, and not before the end of the typing. Gives the time in ms. */
export async function expectSoon(page: Page) {
  await page.waitForFunction(() => window.panel.ready > 0, undefined, { timeout: 5000 });
  const { last, ready } = await page.evaluate(() => window.panel);
  expect(ready - last).toBeLessThan(5000);
  return Math.round(ready - last);
}
