import { expect } from "@playwright/test";

import { texts } from "../b19/login";
import { test } from "../consoleErrors";
import { campaignUrl, hold } from "./change";
import { imageOf, openDemo } from "./kit";
import { push } from "./push";

const t = texts.en.ShareKit;

// B-143 (tester): two fast pushes on one button download one file, with the mouse and with the keyboard, also when the
// shelter closes and opens the kit during the wait. The other button works at the same time.
test("once: more pushes during the wait give one file for each button", async ({ page }) => {
  const kit = await openDemo(page, "en");
  const files: string[] = [];
  page.on("download", (file) => files.push(file.suggestedFilename()));
  const release = await hold(page, campaignUrl);
  const [square, vertical] = [imageOf(kit, "square", "en"), imageOf(kit, "vertical", "en")];
  await square.button.dblclick();
  await expect(square.note).toHaveText(t.making);
  await expect(square.button).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await vertical.button.dblclick();
  await kit.locator("summary").click();
  await kit.locator("summary").click();
  await square.button.click({ force: true });
  release();
  await expect(square.note).toHaveText(t.image.square.done);
  await expect(vertical.note).toHaveText(t.image.vertical.done);
  await push(page, kit, "square", "en");
  expect(files.sort()).toEqual(["Milo-square.jpg", "Milo-square.jpg", "Milo-vertical.jpg"]);
});

test("once: a double click with no wait gives one file", async ({ page }) => {
  const kit = await openDemo(page, "en");
  const files: string[] = [];
  page.on("download", (file) => files.push(file.suggestedFilename()));
  await imageOf(kit, "square", "en").button.dblclick();
  await expect(imageOf(kit, "square", "en").note).toHaveText(t.image.square.done);
  await push(page, kit, "vertical", "en");
  expect(files).toEqual(["Milo-square.jpg", "Milo-vertical.jpg"]);
});
