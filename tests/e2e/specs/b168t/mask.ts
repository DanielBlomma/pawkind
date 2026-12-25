import type { Page } from "@playwright/test";

import { decode } from "./decode";
import type { Shape } from "./geometry";

/**
 * B-168 K2: Chromium renders a clean black outline of the same shape, at the same fractional position, on a white
 * blank page with no other layer. The area starts at (left, top) of the viewport of the app. Its pixels show where the
 * outline must be: fully covered or only partly covered by edge smoothing.
 */
export async function mask(decoder: Page, s: Shape, left: number, top: number, width: number, height: number) {
  await decoder.setViewportSize({ width: width + 8, height: height + 8 });
  await decoder.setContent(
    `<body style="margin:0;background:#fff"><div style="position:absolute;left:${s.x - left}px;top:${s.y - top}px;` +
      `width:${s.w}px;height:${s.h}px;border-radius:${s.r}px;outline:${s.width}px solid #000;outline-offset:${s.offset}px"></div>`,
  );
  const png = await decoder.screenshot({ clip: { x: 0, y: 0, width, height } });
  return decode(decoder, png.toString("base64"));
}
