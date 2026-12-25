import { expect, type Page } from "@playwright/test";

import { decode } from "./decode";
import { mark, scroll, style } from "./maskStyle";

type Box = { x: number; y: number; width: number; height: number };

/**
 * B-168 K2: for a link on 2 or more lines, the mask is the outline that Chromium draws around the lines in the app,
 * with all else hidden and no clip. When the area is not in the window, the page scrolls for the mask only. The mask
 * must not move the lines. Returns the mask and where it starts in the window of the app pictures.
 */
export async function mask(page: Page, decoder: Page, area: Box) {
  const view = page.viewportSize() ?? { width: 0, height: 0 };
  const lines = await mark(page, true);
  const dy = await scroll(page, area.y < 0 ? area.y : Math.max(0, area.y + area.height - view.height));
  const handle = await page.addStyleTag({ content: style });
  const [x, y] = [Math.max(0, area.x), Math.max(0, area.y - dy)];
  const clip = { x, y, width: Math.min(view.width, area.x + area.width) - x, height: Math.min(view.height, area.y - dy + area.height) - y };
  const png = await page.screenshot({ clip, animations: "disabled" });
  const moved = await mark(page, true);
  await handle.evaluate((node) => (node as Element).remove());
  await mark(page, false);
  await scroll(page, -dy);
  expect(moved, "the mask style does not move the lines of the link").toEqual(lines.map(([lx, ly, w, h]) => [lx, ly - dy, w, h]));
  return { picture: await decode(decoder, png.toString("base64")), mx: x, my: y + dy };
}
