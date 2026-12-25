import { expect, type Page, type Route } from "@playwright/test";

import { kitOf } from "../b139t/kit";
import { texts } from "../b19/login";
import { test } from "../consoleErrors";
import { download, openImages } from "./download";

const t = texts.en.ShareKit;
const drawing = "A demo drawing of a cat, not a photo of Milo";
const kitOn = (page: Page) => kitOf(page, "card-milo-vaccines");

/** The answer of the server action that reads the posts (POST to the dashboard). */
const routePosts = (page: Page, handle: (route: Route) => Promise<void>) =>
  page.route("**/shelters/demo", (route) => (route.request().method() === "POST" ? handle(route) : route.fallback()));

test("the images download while the posts wait, and after the posts fail", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await routePosts(page, async (route) => {
    await held;
    await route.fulfill({ status: 200, contentType: "text/plain", body: "no answer" });
  });
  await page.goto("/en/shelters/demo");
  const kit = kitOn(page);
  await openImages(kit, "en", drawing);
  await expect(kit.locator(".share-kit-state")).toHaveText(t.wait);
  expect((await download(page, kit, "square", "en")).name).toBe("Milo-square.jpg");
  await expect(kit.locator(".share-kit-state")).toHaveText(t.wait);
  release();
  await expect(kit.locator(".share-kit-state")).toHaveText(t.error);
  expect((await download(page, kit, "vertical", "en")).name).toBe("Milo-vertical.jpg");
});
