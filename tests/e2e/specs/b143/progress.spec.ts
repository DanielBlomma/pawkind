import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { bothSizes, expectInFreePart, progressText } from "./box";
import { make } from "./make";
import { serveModules } from "./modules";
import { near, pixels } from "./pixels";
import { stubCampaign } from "./stub";

const image = "/demo/dog.svg";

test.beforeEach(async ({ page }) => {
  await serveModules(page);
  await page.goto("/en/help");
});

for (const size of bothSizes) {
  test(`the ${size} image of more than the target has the true percent and a full bar`, async ({ page }) => {
    await stubCampaign(page, { raised: 1234567.5, target: 50000, image });
    const made = await make(page, "test", size, "ms");
    expect(progressText(made)).toBe("RM 1,234,567.50 terkumpul daripada RM 50,000 (2,469%)");
    expectInFreePart(made, size);
    // The last px in the middle of the bar are marigold, and above the bar the image is black.
    const [x, y] = size === "square" ? [996, 954] : [948, 602];
    const { colors } = await pixels(page, made, [[x, y], [x, y - 24]]);
    expect(near(colors[0], [227, 169, 59]), `the end of the bar: ${colors[0]}`).toBe(true);
    expect(near(colors[1], [0, 0, 0]), `above the bar: ${colors[1]}`).toBe(true);
  });
}

test("the image reads the campaign again each time, so the progress is not old", async ({ page }) => {
  await stubCampaign(page, { raised: 100, image });
  expect(progressText(await make(page, "test", "square", "en"))).toContain("RM 100 raised");
  await stubCampaign(page, { raised: 200, image });
  expect(progressText(await make(page, "test", "square", "en"))).toContain("RM 200 raised");
});
