import type { Page } from "@playwright/test";

import { decode } from "./decode";
import type { Shape } from "./geometry";

/**
 * B-168 K2: Chromium renders a clean black outline of the same shape, at the same fractional position, on a white
 * blank page with no other layer and no clip. The area (not clamped to the window) starts at its x, y in the window of the app. For a control
 * with one box: no ancestor (for example contain: paint) can clip this mask.
 */
export async function clean(decoder: Page, s: Shape, clip: { x: number; y: number; width: number; height: number }) {
  await decoder.setViewportSize({ width: clip.width + 8, height: clip.height + 8 });
  await decoder.setContent(
    `<body style="margin:0;background:#fff"><div style="position:absolute;left:${s.x - clip.x}px;top:${s.y - clip.y}px;` +
      `width:${s.w}px;height:${s.h}px;border-radius:${s.r}px;outline:${s.width}px solid #000;outline-offset:${s.offset}px"></div>`,
  );
  const png = await decoder.screenshot({ clip: { x: 0, y: 0, width: clip.width, height: clip.height } });
  return decode(decoder, png.toString("base64"));
}
