import type { Page } from "@playwright/test";

import type { Made } from "./types";

export type Picture = { width: number; height: number; colors: number[][] };

/** The size of the image and its colours [r, g, b] at the points. */
export function pixels(page: Page, made: Made, points: [x: number, y: number][]): Promise<Picture> {
  return page.evaluate(async ({ type, bytes, points }) => {
    const image = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type }));
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [image.width, image.height];
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const colors = points.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data].slice(0, 3));
    return { width: canvas.width, height: canvas.height, colors };
  }, { type: made.type, bytes: made.bytes!, points });
}

/** True when each part of the colour is near the other (JPEG changes a colour a little). */
export const near = (a: number[], b: number[]) => a.every((part, index) => Math.abs(part - b[index]) <= 12);
