import type { Page } from "@playwright/test";

/** Shows only the black outline of the control with the focus, on white, with no clip on it or its ancestors. */
export const style = `html{visibility:hidden!important;background:#fff!important}
[data-b168-up],[data-b168-mask]{contain:none!important;overflow:visible!important;clip-path:none!important}
[data-b168-mask]{visibility:visible!important;color:transparent!important;background:none!important;
border-color:transparent!important;box-shadow:none!important;text-shadow:none!important;outline-color:#000!important}
[data-b168-mask] *,[data-b168-mask]::before,[data-b168-mask]::after{visibility:hidden!important}`;

/** Marks the control with the focus and its ancestors, or removes the marks. Returns the boxes of its lines. */
export const mark = (page: Page, on: boolean) =>
  page.evaluate((on) => {
    const element = document.activeElement as HTMLElement;
    element.toggleAttribute("data-b168-mask", on);
    for (let p = element.parentElement; p; p = p.parentElement) p.toggleAttribute("data-b168-up", on);
    return [...element.getClientRects()].map((r) => [r.x, r.y, r.width, r.height]);
  }, on);

/** Scrolls the window by dy (instant). Returns the real change of the scroll position. */
export const scroll = (page: Page, dy: number) =>
  page.evaluate((dy) => {
    const before = window.scrollY;
    window.scrollBy({ top: dy, behavior: "instant" });
    return window.scrollY - before;
  }, dy);
