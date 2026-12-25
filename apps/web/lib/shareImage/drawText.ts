import { darkSectionTheme as colors } from "@pawkind/design-system";

import { fitText, lineHeight, type Area } from "./fitText";

export type Font = (size: number) => string;
/** The fonts of the app (app/fonts/fonts.css): Outfit for a title, and Inter for the other texts. */
export const titleFont: Font = (size) => `700 ${size}px Outfit, sans-serif`;
export const textFont: Font = (size) => `600 ${size}px Inter, sans-serif`;

export type Box = Area & { x: number; y: number };
export type Style = { font: Font; sizes: readonly number[] };

/** Draws the text from the top of the box, in the largest of the sizes that fits. */
export function drawText(ctx: CanvasRenderingContext2D, text: string, box: Box, { font, sizes }: Style) {
  function measure(part: string, size: number) {
    ctx.font = font(size);
    return ctx.measureText(part).width;
  }
  const { size, lines } = fitText(text, box, sizes, measure);
  ctx.font = font(size);
  ctx.fillStyle = colors.foreground;
  // The baseline of a line is at 0.9 of the font size below its top.
  lines.forEach((line, index) => ctx.fillText(line, box.x, box.y + (index * lineHeight + 0.9) * size));
}
