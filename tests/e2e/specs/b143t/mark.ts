import { expect, type Page } from "@playwright/test";

import { different, marigold } from "./compare";

// The paw of the brand as it was before B-143 (components/shell/PawMark.tsx), 56 px, marigold on black. It is a fixed
// reference: a change of the shapes in the app does not change it.
const toes = [[7, 11], [13, 6], [20, 6], [26, 11]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="4"/>`);
const pad = '<path d="M16 29 C6 22 7 14 12 14 c2 0 3.2 1.2 4 2.6 C16.8 15.2 18 14 20 14 c5 0 6 8-4 15z"/>';
const view = '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 32 32">';
const paw = `${view}<rect width="32" height="32"/><g fill="rgb(${marigold})">${toes.join("")}${pad}</g></svg>`;

/** The pixels of 56 x 56 px of the picture, from the point (x, y). */
async function part(page: Page, type: string, bytes: Buffer, x: number, y: number) {
  const data = await page.evaluate(async ([src, x, y]) => {
    const image = Object.assign(new Image(), { src });
    await image.decode();
    const context = Object.assign(document.createElement("canvas"), { width: 56, height: 56 }).getContext("2d")!;
    context.drawImage(image, -x, -y);
    return [...context.getImageData(0, 0, 56, 56).data];
  }, [`data:${type};base64,${bytes.toString("base64")}`, x, y] as const);
  return { width: 56, height: 56, data: Buffer.from(data) };
}

/** The PawKind paw is at the point (x, y) of the JPEG file, with its exact shape. */
export async function expectPaw(page: Page, file: Buffer, x: number, y: number) {
  const real = await part(page, "image/jpeg", file, x, y);
  const want = await part(page, "image/svg+xml", Buffer.from(paw), 0, 0);
  expect(different(real, want, [0, 0, 56, 56]), "the paw").toBeLessThan(0.02);
}
