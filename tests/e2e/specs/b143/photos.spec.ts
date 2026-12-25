import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { bothSizes, photoArea } from "./box";
import { make } from "./make";
import { serveModules } from "./modules";
import { photos } from "./photoCases";
import { near, pixels } from "./pixels";
import { stubCampaign, stubPhoto } from "./stub";

const [red, blue, cream] = [[255, 0, 0], [0, 0, 255], [245, 239, 227]];

/** B-143: a photo fills its area and keeps its proportions, and a transparent photo shows on cream. */
for (const photo of photos) {
  const name = `${photo.type} ${photo.width}x${photo.height}${photo.transparent ? " transparent" : ""}`;
  for (const size of bothSizes) {
    test(`${name}: the ${size} image has a full photo area without a stretch`, async ({ page }) => {
      await serveModules(page);
      await page.goto("/en/help");
      await stubPhoto(page, photo);
      await stubCampaign(page, {});
      const made = await make(page, "test", size, "en");
      const { y, height } = photoArea[size];
      const middle = y + height / 2;
      // The radius of the circle in the image, when the photo covers the area with one scale.
      const radius = (Math.min(photo.width, photo.height) / 4) * Math.max(1080 / photo.width, height / photo.height);
      const back = photo.transparent ? cream : blue;
      const points: [x: number, y: number, color: number[]][] = [
        [4, y + 4, back],
        [1075, y + 4, back],
        [4, y + height - 5, back],
        [1075, y + height - 5, back],
        [540 - radius + 8, middle, red],
        [540 + radius - 8, middle, red],
        [540, Math.max(middle - radius + 8, y + 4), red],
        [540 + radius + 8, middle, back],
      ];
      const { colors } = await pixels(page, made, points.map(([left, top]) => [left, top]));
      colors.forEach((color, index) => expect(near(color, points[index][2]), `point ${index}: ${color}`).toBe(true));
    });
  }
}
