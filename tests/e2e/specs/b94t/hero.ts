import type { Locator } from "@playwright/test";

/** The upright size and three colour samples of the decoded hero photo (the CSS background), and its URL and box. */
export function heroPhoto(hero: Locator) {
  return hero.evaluate(async (el) => {
    const url = getComputedStyle(el).backgroundImage.slice(5, -2);
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The browser gives no 2D canvas context");
    context.drawImage(image, 0, 0);
    const at = (x: number, y: number) => Array.from(context.getImageData(x, y, 1, 1).data.slice(0, 3));
    const box = el.getBoundingClientRect();
    return {
      url,
      size: [image.naturalWidth, image.naturalHeight],
      top: at(200, 100),
      mark: at(200, 240),
      bottom: at(200, 450),
      seen: el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && box.width > 0 && box.height > 0,
    };
  });
}

/** The colour is near the expected colour (the JPEG encode changes some values a little). */
const near = (got: number[], want: number[]) =>
  got.length === 3 && got.every((value, i) => Math.abs(value - want[i]) < 24);

/** The upright first picture of files/camera-mpf.jpg: marigold at the top, a navy mark, cream at the bottom. */
export const uprightColours = (shown: { top: number[]; mark: number[]; bottom: number[] }) =>
  near(shown.top, [245, 165, 36]) && near(shown.mark, [20, 30, 80]) && near(shown.bottom, [250, 240, 220]);
