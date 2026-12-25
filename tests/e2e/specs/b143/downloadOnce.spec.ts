import { expect, type Page } from "@playwright/test";

import { kitOf } from "../b139t/kit";
import { texts } from "../b19/login";
import { test } from "../consoleErrors";
import { download, openImages } from "./download";
import { partOf } from "./part";

const t = texts.en.ShareKit;
const drawing = "A demo drawing of a cat, not a photo of Milo";
const kitOn = (page: Page) => kitOf(page, "card-milo-vaccines");

test("more pushes during the wait download one file", async ({ page }) => {
  await page.goto("/en/shelters/demo");
  const kit = kitOn(page);
  await openImages(kit, "en", drawing);
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route("**/api/campaigns/milo-vaccines", (route) => held.then(() => route.fallback()));
  const files: string[] = [];
  page.on("download", (file) => files.push(file.suggestedFilename()));
  const { button, note } = partOf(kit, "square", "en");
  await button.dblclick();
  await expect(note).toHaveText(t.making);
  await expect(button).toHaveAttribute("aria-disabled", "true");
  await button.click({ force: true });
  release();
  await expect(note).toHaveText(t.image.square.done);
  await download(page, kit, "vertical", "en");
  expect(files).toEqual(["Milo-square.jpg", "Milo-vertical.jpg"]);
});
