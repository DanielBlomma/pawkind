import { expect, type Page } from "@playwright/test";

import { decode } from "./decode";

/** Shows only the black outline of the control with the focus, on white, with no ancestor clip. */
const style = `html{visibility:hidden!important;background:#fff!important}
[data-b168-up]{contain:none!important;overflow:visible!important;clip-path:none!important}
[data-b168-mask]{visibility:visible!important;color:transparent!important;background:none!important;
border-color:transparent!important;box-shadow:none!important;text-shadow:none!important;outline-color:#000!important}
[data-b168-mask] *,[data-b168-mask]::before,[data-b168-mask]::after{visibility:hidden!important}`;

/** Marks the control with the focus and its ancestors, or removes the marks. Returns the boxes of the lines. */
const mark = (page: Page, on: boolean) =>
  page.evaluate((on) => {
    const element = document.activeElement as HTMLElement;
    element.toggleAttribute("data-b168-mask", on);
    for (let p = element.parentElement; p; p = p.parentElement) p.toggleAttribute("data-b168-up", on);
    return JSON.stringify([...element.getClientRects()]);
  }, on);

/**
 * B-168 K2: for a link on 2 or more lines, the mask is the outline that Chromium draws around the lines in the app,
 * with all else hidden and no ancestor clip. The mask must not move the lines. Its black pixels show the stroke.
 */
export async function mask(page: Page, decoder: Page, clip: { x: number; y: number; width: number; height: number }) {
  const lines = await mark(page, true);
  const handle = await page.addStyleTag({ content: style });
  const png = await page.screenshot({ clip, animations: "disabled" });
  const moved = await mark(page, true);
  await handle.evaluate((node) => (node as Element).remove());
  await mark(page, false);
  expect(moved, "the mask style does not move the lines of the link").toBe(lines);
  return decode(decoder, png.toString("base64"));
}
