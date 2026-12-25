import type { Page } from "@playwright/test";

import { focusOf } from "../theme/focus";
import { decode, pictures } from "./decode";
import { clean } from "./clean";
import { mask } from "./mask";
import { shapeOf } from "./geometry";
import { stroke } from "./stroke";

/**
 * B-168 K2: measures the focus outline of the control with the focus on its real pixels: a picture with the outline
 * and one without it, 24 px around the control (clamped to the window). Returns null when the body has the focus.
 */
export async function measure(page: Page, decoder: Page) {
  const focus = await focusOf(page);
  if (!focus) return null;
  const s = await shapeOf(page);
  const view = page.viewportSize() ?? { width: 0, height: 0 };
  const [mx, my] = [Math.floor(s.x - 24), Math.floor(s.y - 24)];
  const area = { x: mx, y: my, width: Math.ceil(s.x + s.w + 24) - mx, height: Math.ceil(s.y + s.h + 24) - my };
  const [x, y] = [Math.max(0, mx), Math.max(0, my)];
  const clip = { x, y, width: Math.min(view.width, mx + area.width) - x, height: Math.min(view.height, my + area.height) - y };
  const { on, off } = await pictures(page, clip);
  const [a, b] = [await decode(decoder, on), await decode(decoder, off)];
  const lines = await page.evaluate(() => document.activeElement?.getClientRects().length ?? 0);
  const ref = lines > 1 ? await mask(page, decoder, clip) : await clean(decoder, s, area);
  const o = lines > 1 ? { mx: x, my: y, px: x, py: y } : { mx, my, px: x, py: y };
  const { worst, failed, bad } = stroke(a, b, ref, Math.ceil(s.width) + 1, o);
  return { name: focus.name, style: focus.style, css: focus.width, worst, failed, on, off, bad };
}
