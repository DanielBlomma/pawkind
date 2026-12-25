import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { bothSizes, expectInFreePart, titleLines } from "./box";
import { make } from "./make";
import { serveModules } from "./modules";
import { stubCampaign } from "./stub";

const image = "/demo/dog.svg";

test.beforeEach(async ({ page }) => {
  await serveModules(page);
  await page.goto("/en/help");
});

for (const size of bothSizes) {
  test(`the ${size} image keeps a word of 60 letters in the image with all its letters`, async ({ page }) => {
    const word = "Kucing".repeat(10);
    await stubCampaign(page, { name: word, image });
    const made = await make(page, "test", size, "en");
    expect(titleLines(made).join("")).toBe(word);
    expectInFreePart(made, size);
  });

  test(`the ${size} image of one word of 1,000 letters, or of one very wide emoji, ends with …`, async ({ page }) => {
    await stubCampaign(page, { name: "x".repeat(1000), image });
    const word = await make(page, "test", size, "en");
    expect(titleLines(word).join("")).toMatch(/^x{40,}…$/);
    expectInFreePart(word, size);
    await stubCampaign(page, { name: Array(101).fill("👩").join("\u200d"), image });
    const emoji = await make(page, "test", size, "en");
    expect(titleLines(emoji)).toEqual(["…"]);
    expectInFreePart(emoji, size);
  });
}
