import { expect, type Locator } from "@playwright/test";

import { animalCheck } from "./animal";
import { drawingPixels } from "./pixels";
import { ringCheck } from "./ring";

/**
 * The image as the user sees it (an element screenshot) must show the full drawing:
 * - each animal pixel of a reference drawing at the same size has the same color in the screenshot, and
 * - a ring 2 px inside the edges (without the round corners) has only the background color of the drawing.
 */
export async function expectFullDrawing(image: Locator, where: string) {
  await image.scrollIntoViewIfNeeded();
  await expect(image).toHaveJSProperty("complete", true);
  await image.evaluate((element: HTMLImageElement) => element.decode());
  const screenshot = (await image.screenshot()).toString("base64");
  const pixels = await image.evaluate(drawingPixels, screenshot);
  const result = { size: `${pixels.width}x${pixels.height}`, ...animalCheck(pixels), ...ringCheck(pixels) };
  expect(result.animal, `${where}: the reference has animal pixels`).toBeGreaterThan(200);
  // A soft check, so that the report names each image that is cut.
  expect.soft(result, `${where}: the image shows the full drawing`).toMatchObject({ wrong: 0, ring: 0 });
}
