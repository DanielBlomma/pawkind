import type { Locator, Page } from "@playwright/test";

/** A 300×400 PNG with a mark at each edge: red top, green right, blue bottom, yellow left. */
export async function edgePhoto(page: Page) {
  const base64 = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 300, height: 400 });
    const g = canvas.getContext("2d")!;
    const marks: [string, number, number, number, number][] = [
      ["#888", 0, 0, 300, 400], ["#f00", 0, 0, 300, 16], ["#0a0", 284, 0, 16, 400],
      ["#00f", 0, 384, 300, 16], ["#ff0", 0, 0, 16, 400],
    ];
    for (const [colour, x, y, w, h] of marks) {
      g.fillStyle = colour;
      g.fillRect(x, y, w, h);
    }
    return canvas.toDataURL("image/png").split(",")[1];
  });
  return { name: "edges.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}

/** The colour that the screen shows at the middle of each edge of the element: top, right, bottom, left. */
export async function edgeColours(page: Page, target: Locator) {
  const png = (await target.screenshot()).toString("base64");
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const [w, h] = [image.width, image.height];
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const g = canvas.getContext("2d")!;
    g.drawImage(image, 0, 0);
    const name = ([r, gr, b]: number[]) =>
      r > 180 && gr > 180 && b < 90 ? "yellow" : r > 180 && gr < 90 ? "red" : gr > 110 && r < 80 ? "green" : b > 180 && r < 80 ? "blue" : "other";
    const at = (x: number, y: number) => name(Array.from(g.getImageData(x, y, 1, 1).data));
    return [at(w / 2, 3), at(w - 4, h / 2), at(w / 2, h - 4), at(3, h / 2)];
  }, png);
}
