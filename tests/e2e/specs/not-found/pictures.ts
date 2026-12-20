import { expect, type Page } from "@playwright/test";

// The pictures of the proof (BEVIS_DIR): the name of the picture for each address.
export const pictures: Record<string, string> = {
  "/en/xx": "k1-en",
  "/ms/xx": "k1-ms",
  "/xx": "k1-no-locale",
  "/fr/xx": "k1-unknown-locale",
  "/MS/xx": "k1-uppercase",
  "/ms/a/b/c": "k1-deep",
  "/unknown.txt": "k1-file",
  "/ms/a.b": "k1-dot",
};

export async function takePictures(page: Page, name: string | undefined) {
  if (!process.env.BEVIS_DIR || !name) return;
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}-${width}.png` });
  }
}
