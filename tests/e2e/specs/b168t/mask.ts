import type { Page } from "@playwright/test";

import { decode } from "./decode";

/** Shows only the black outline of the control with the focus, on white: no text, no images, no other layer. */
const style = `html{visibility:hidden!important;background:#fff!important}
[data-b168-mask]{visibility:visible!important;color:transparent!important;background:none!important;
border-color:transparent!important;box-shadow:none!important;text-shadow:none!important;outline-color:#000!important}
[data-b168-mask] *,[data-b168-mask]::before,[data-b168-mask]::after{visibility:hidden!important}`;

/**
 * B-168 K2: for a link on 2 or more lines, the mask is the outline that Chromium draws around the lines, in the same
 * layout, with all else hidden. Its black pixels show where the outline must be. An ancestor clip also clips it.
 */
export async function mask(page: Page, decoder: Page, clip: { x: number; y: number; width: number; height: number }) {
  // First the attribute: a control that the style hides loses the focus.
  await page.evaluate(() => document.activeElement?.setAttribute("data-b168-mask", ""));
  const handle = await page.addStyleTag({ content: style });
  const png = await page.screenshot({ clip, animations: "disabled" });
  await handle.evaluate((node) => (node as Element).remove());
  await page.evaluate(() => document.querySelector("[data-b168-mask]")?.removeAttribute("data-b168-mask"));
  return decode(decoder, png.toString("base64"));
}
