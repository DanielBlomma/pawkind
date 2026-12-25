import type { Page } from "@playwright/test";

import { focusOf } from "../theme/focus";
import { decode, pictures } from "./decode";
import { clean } from "./clean";
import { mask } from "./mask";
import { shapeOf } from "./geometry";
import { stroke } from "./stroke";

/**
 * B-168 K2: measures the focus outline of the control with the focus on its real pixels: a picture with the outline
 * and one without it, 24 px around the control, inside the window. Returns null when the body has the focus.
 */
export async function measure(page: Page, decoder: Page) {
  const focus = await focusOf(page);
  if (!focus) return null;
  const s = await shapeOf(page);
  const view = page.viewportSize() ?? { width: 0, height: 0 };
  const d = s.offset + s.width;
  const inside = s.x - d >= 0 && s.y - d >= 0 && s.x + s.w + d <= view.width && s.y + s.h + d <= view.height;
  const [x, y] = [Math.max(0, Math.floor(s.x - 24)), Math.max(0, Math.floor(s.y - 24))];
  const width = Math.min(view.width, Math.ceil(s.x + s.w + 24)) - x;
  const clip = { x, y, width, height: Math.min(view.height, Math.ceil(s.y + s.h + 24)) - y };
  const { on, off } = await pictures(page, clip);
  const [a, b] = [await decode(decoder, on), await decode(decoder, off)];
  const lines = await page.evaluate(() => document.activeElement?.getClientRects().length ?? 0);
  const ref = lines > 1 ? await mask(page, decoder, clip) : await clean(decoder, s, clip);
  const { worst, failed, bad } = stroke(a, b, ref, s, x, y);
  return { name: focus.name, style: focus.style, css: focus.width, inside, worst, failed, on, off, bad };
}
