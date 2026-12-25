import { expect, type Page } from "@playwright/test";

type Watch = { last: number; gap: number; ready: number };

declare global {
  interface Window {
    panel: Watch;
  }
}

/** Runs in the page: the time of the last key, the longest time between two keys, and the first frame that draws the group. */
function watch(group: string[]) {
  const panel: Watch = (window.panel = { last: 0, gap: 0, ready: 0 });
  const drawn = (element: Element) => {
    const { width, height } = element.getBoundingClientRect();
    return element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && width > 0 && height > 0;
  };
  document.addEventListener("input", () => {
    const now = performance.now();
    if (panel.last) panel.gap = Math.max(panel.gap, now - panel.last);
    panel.last = now;
  });
  function frame() {
    const items = [...document.querySelectorAll("main form .text-suggestions li")].filter(drawn);
    const shown = items.map((item) => item.querySelector("p")!).filter(drawn);
    const same = JSON.stringify(shown.map((text) => text.textContent)) === JSON.stringify(group);
    if (same && !panel.ready) panel.ready = performance.now();
    requestAnimationFrame(frame);
  }
  frame();
}

/** Call it before the first key. The group is not on the page yet. */
export async function watchPanel(page: Page, group: string[]) {
  await page.evaluate(watch, group);
  expect(await page.evaluate(() => window.panel.ready)).toBe(0);
}

/** The first frame with the group comes after the last key, and in five seconds. Gives the time in ms. */
export async function expectSoon(page: Page) {
  await page.waitForFunction(() => window.panel.ready > 0, undefined, { timeout: 6000 });
  const { last, gap, ready } = await page.evaluate(() => window.panel);
  expect(gap, "the longest time between two keys").toBeLessThan(1000);
  expect(ready - last).toBeGreaterThan(0);
  expect(ready - last).toBeLessThan(5000);
  return Math.round(ready - last);
}
