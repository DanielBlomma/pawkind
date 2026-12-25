import { writeFileSync } from "node:fs";

import type { Page } from "@playwright/test";

import type { Tile } from "./tiles";

const folder = new URL("../../../../.orkestern/bevis/", import.meta.url).pathname;

/** Saves the tiles in one picture (proof, not in git), one under the other, each under its label. */
export async function save(decoder: Page, tiles: Tile[], name: string) {
  const bytes = await decoder.evaluate(async (tiles) => {
    const load = async (png: string) => createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const images = await Promise.all(tiles.map((t) => load(t.png)));
    const width = Math.max(...images.map((i) => i.width)) + 16;
    const canvas = new OffscreenCanvas(width, images.reduce((sum, i) => sum + i.height + 32, 8));
    const context = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.font = "16px sans-serif";
    let top = 8;
    images.forEach((image, i) => {
      context.fillStyle = "#000000";
      context.fillText(tiles[i].label, 8, top + 16);
      context.drawImage(image, 8, top + 24);
      top += image.height + 32;
    });
    return [...new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())];
  }, tiles);
  writeFileSync(`${folder}${name}`, Buffer.from(bytes));
}
