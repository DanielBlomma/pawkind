import { darkSectionTheme as colors } from "@pawkind/design-system";

import type { ShareLayout } from "./layouts";

/** Fills the full width of the photo area and keeps the proportions of the photo. A transparent photo shows on cream. */
export function drawPhoto(ctx: CanvasRenderingContext2D, image: HTMLImageElement, { width, photo }: ShareLayout) {
  const scale = Math.max(width / image.naturalWidth, photo.height / image.naturalHeight);
  const [w, h] = [image.naturalWidth * scale, image.naturalHeight * scale];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, photo.y, width, photo.height);
  ctx.clip();
  ctx.fillStyle = colors.foreground;
  ctx.fillRect(0, photo.y, width, photo.height);
  ctx.drawImage(image, (width - w) / 2, photo.y + (photo.height - h) / 2, w, h);
  ctx.restore();
}
