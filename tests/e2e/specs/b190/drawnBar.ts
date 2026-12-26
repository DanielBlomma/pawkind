import type { Locator } from "@playwright/test";

/** The [r, g, b] pixels as #RRGGBB, from the RGBA data of a canvas. */
const colours = (data: number[]) =>
  Array.from({ length: data.length / 4 }, (_, i) => `#${Buffer.from(data.slice(i * 4, i * 4 + 3)).toString("hex").toUpperCase()}`);

/** The drawn colours of a card bar: the card above it, and each pixel of its middle row from left to right. */
export async function drawnBar(card: Locator) {
  const part = card.locator(".card-progress");
  const png = (await part.screenshot({ animations: "disabled" })).toString("base64");
  const drawn = await part.evaluate(async (element, png) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
    context.drawImage(image, 0, 0);
    const box = element.getBoundingClientRect();
    const bar = element.querySelector(".card-bar")!.getBoundingClientRect();
    const [left, top, width] = [Math.round(bar.x - box.x), Math.floor(bar.y - box.y), Math.floor(bar.width)];
    return {
      // The bar has a space of 8 px above it.
      card: [...context.getImageData(left + 20, top - 4, 1, 1).data],
      row: [...context.getImageData(left, top + Math.floor(bar.height / 2), width, 1).data],
    };
  }, png);
  return { card: colours(drawn.card)[0], row: colours(drawn.row) };
}
