import type { Page } from "@playwright/test";

/** Whether an svg picture paints a pixel: window.pkInk(svg, width, height). */
export type Ink = (svg: string, width: number, height: number) => Promise<boolean>;

/** Puts pkInk into the page. It draws the svg on a transparent canvas and looks for a pixel that is not clear. */
export function installInk(page: Page) {
  return page.evaluate(() => {
    const ink: Ink = async (svg, width, height) => {
      const image = new Image();
      image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
      await image.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: Math.ceil(width), height: Math.ceil(height) });
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      for (let alpha = 3; alpha < data.length; alpha += 4) if (data[alpha]) return true;
      return false;
    };
    Object.assign(window, { pkInk: ink });
  });
}
