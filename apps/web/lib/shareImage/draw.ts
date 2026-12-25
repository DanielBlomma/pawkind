import { darkSectionTheme as colors } from "@pawkind/design-system";

import type { Progress } from "../useProgress";
import { drawMark, markHeight } from "./drawMark";
import { drawPhoto } from "./drawPhoto";
import { drawText, textFont, titleFont, type Box } from "./drawText";
import type { ShareLayout } from "./layouts";

const gap = 28;
const barHeight = 20;
/** Two lines of the progress text in its largest size. */
const progressHeight = 92;
const title = { font: titleFont, sizes: [88, 80, 72, 64, 56, 48, 44] };
const progressText = { font: textFont, sizes: [40, 36, 32, 28] };

function drawBar(ctx: CanvasRenderingContext2D, { x, y, width }: Box, full: number) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, barHeight, barHeight / 2);
  ctx.clip();
  ctx.fillStyle = colors.disabledSurface;
  ctx.fillRect(x, y, width, barHeight);
  ctx.fillStyle = colors.accent;
  ctx.fillRect(x, y, width * full, barHeight);
  ctx.restore();
}

export type ShareTexts = { demo: string; title: string; progress: Progress };

/** Draws the share image: the photo at the top, and all the texts in the text box on black. */
export function draw(ctx: CanvasRenderingContext2D, layout: ShareLayout, photo: HTMLImageElement, texts: ShareTexts) {
  const { width, height, photoHeight, box } = layout;
  drawPhoto(ctx, photo, layout);
  ctx.fillStyle = colors.surfaceRaised;
  ctx.fillRect(0, photoHeight, width, height - photoHeight);
  drawMark(ctx, box, texts.demo);
  const progressTop = box.y + box.height - progressHeight;
  const barTop = progressTop - gap / 2 - barHeight;
  const titleTop = box.y + markHeight + gap;
  drawText(ctx, texts.title, { ...box, y: titleTop, height: barTop - gap - titleTop }, title);
  drawBar(ctx, { ...box, y: barTop }, texts.progress.full);
  drawText(ctx, texts.progress.text, { ...box, y: progressTop, height: progressHeight }, progressText);
}
