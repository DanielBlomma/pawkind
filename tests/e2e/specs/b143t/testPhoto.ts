import type { Page } from "@playwright/test";

export type Kind = { type: "image/jpeg" | "image/png" | "image/webp"; width: number; height: number; clear?: boolean };

/**
 * A real photo file that the browser encodes: 4 colours in the 4 quarters and a white circle in the middle, so a stretch,
 * a turn or a missing part is easy to see. clear: the right quarters and the circle are transparent.
 */
export async function testPhoto(page: Page, { type, width, height, clear = false }: Kind) {
  const base64 = await page.evaluate(([type, width, height, clear]) => {
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    const context = canvas.getContext("2d")!;
    ["#c02020", "#2050c0", "#208040", "#802080"].forEach((color, index) => {
      context.fillStyle = color;
      const [x, y] = [index % 2, Math.floor(index / 2)];
      if (!clear || x === 0) context.fillRect((x * width) / 2, (y * height) / 2, width / 2, height / 2);
    });
    if (clear) context.globalCompositeOperation = "destination-out";
    context.fillStyle = "#ffffff";
    context.arc(width / 2, height / 2, Math.min(width, height) / 4, 0, 7);
    context.fill();
    return canvas.toDataURL(type, 0.9).split(",")[1];
  }, [type, width, height, clear] as const);
  return { name: `luna.${type.split("/")[1]}`, mimeType: type, buffer: Buffer.from(base64, "base64") };
}
