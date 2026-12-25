import { darkSectionTheme as colors } from "@pawkind/design-system";

import type { ShareLayout } from "./layouts";

/** Fills the top of the image with the photo and keeps its proportions. A transparent photo shows on cream. */
export function drawPhoto(ctx: CanvasRenderingContext2D, photo: HTMLImageElement, { width, photoHeight }: ShareLayout) {
  const scale = Math.max(width / photo.naturalWidth, photoHeight / photo.naturalHeight);
  const [w, h] = [photo.naturalWidth * scale, photo.naturalHeight * scale];
  ctx.fillStyle = colors.foreground;
  ctx.fillRect(0, 0, width, photoHeight);
  ctx.drawImage(photo, (width - w) / 2, (photoHeight - h) / 2, w, h);
}
