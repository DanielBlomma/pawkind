import { darkSectionTheme as colors } from "@pawkind/design-system";

import { pawBox, pawPad, pawToe, pawToes } from "../pawShapes";
import { textFont, titleFont, type Box } from "./drawText";

/** The height of the row with the mark and the label. */
export const markHeight = 56;
const labelPadding = 24;

function drawPaw(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const paw = new Path2D(pawPad);
  for (const { cx, cy } of pawToes) {
    const toe = new Path2D();
    toe.ellipse(cx, cy, pawToe.rx, pawToe.ry, 0, 0, 2 * Math.PI);
    paw.addPath(toe);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / pawBox, size / pawBox);
  ctx.fillStyle = colors.accent;
  ctx.fill(paw);
  ctx.restore();
}

/** The PawKind mark (the paw and the name) at the left of the box, and the "Demo" label (#2127) at the right. */
export function drawMark(ctx: CanvasRenderingContext2D, { x, y, width }: Box, demo: string) {
  drawPaw(ctx, x, y, markHeight);
  ctx.fillStyle = colors.foreground;
  ctx.font = titleFont(44);
  ctx.fillText("PawKind", x + markHeight + 16, y + 43);
  ctx.font = textFont(30);
  const labelWidth = ctx.measureText(demo).width + 2 * labelPadding;
  const left = x + width - labelWidth;
  ctx.fillText(demo, left + labelPadding, y + 39);
  ctx.beginPath();
  ctx.roundRect(left + 1.5, y + 1.5, labelWidth - 3, markHeight - 3, markHeight / 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = colors.accent;
  ctx.stroke();
}
