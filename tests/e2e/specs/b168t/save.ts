import { mkdirSync, writeFileSync } from "node:fs";

import type { Page } from "@playwright/test";

import { passes, type Tile } from "./tiles";

/**
 * Saves the tiles in one picture in BEVIS_DIR (proof, not in git), only when it is set. Each tile has its label, the
 * picture with the outline (red: the outline pixels below 3:1 or hidden) and the picture without the outline.
 */
export async function save(decoder: Page, tiles: Tile[], name: string) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  const bytes = await decoder.evaluate(async (tiles) => {
    const load = async (png: string) => createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const images = await Promise.all(tiles.flatMap((t) => [load(t.on), load(t.off)]));
    const width = Math.max(...images.map((i) => i.width)) * 2 + 24;
    const canvas = new OffscreenCanvas(width, tiles.reduce((sum, _, i) => sum + images[i * 2].height + 32, 8));
    const context = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.font = "15px sans-serif";
    let top = 8;
    tiles.forEach((tile, i) => {
      context.fillStyle = tile.fail ? "#c00000" : "#000000";
      context.fillText(tile.label, 8, top + 16);
      context.drawImage(images[i * 2], 8, top + 24);
      context.drawImage(images[i * 2 + 1], 16 + images[i * 2].width, top + 24);
      context.fillStyle = "#ff0000";
      for (const [x, y] of tile.bad) context.fillRect(8 + x, top + 24 + y, 1, 1);
      top += images[i * 2].height + 32;
    });
    return [...new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())];
  }, tiles.map((tile) => ({ ...tile, fail: !passes(tile) })));
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${name}`, Buffer.from(bytes));
}
