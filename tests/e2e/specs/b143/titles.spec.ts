import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { bothSizes, expectInFreePart, titleLines } from "./box";
import { make } from "./make";
import { serveModules } from "./modules";
import { stubCampaign } from "./stub";

const image = "/demo/dog.svg";
const long = "Surgery and warm blankets for the old shelter dog Bella ".repeat(18).trim();

test.beforeEach(async ({ page }) => {
  await serveModules(page);
  await page.goto("/en/help");
});

for (const size of bothSizes) {
  test(`the ${size} image of a title of 1,000 characters ends after a full word`, async ({ page }) => {
    await stubCampaign(page, { name: long, image });
    const made = await make(page, "test", size, "en");
    const shown = titleLines(made).join(" ");
    expect(shown.endsWith("…")).toBe(true);
    expect(long.startsWith(`${shown.slice(0, -1)} `)).toBe(true);
    expectInFreePart(made, size);
  });

  test(`the ${size} image keeps a word of 60 letters in the image with all its letters`, async ({ page }) => {
    const word = "Kucing".repeat(10);
    await stubCampaign(page, { name: word, image });
    const made = await make(page, "test", size, "en");
    expect(titleLines(made).join("")).toBe(word);
    expectInFreePart(made, size);
  });

  test(`the ${size} image of a title in Chinese letters is made`, async ({ page }) => {
    await stubCampaign(page, { name: "小猫", image });
    const made = await make(page, "test", size, "en");
    expect([made.result, ...titleLines(made)]).toEqual(["image", "小猫"]);
  });
}
