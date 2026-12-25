import { expect } from "@playwright/test";

import { milo as facts, standard } from "../b139t/expected";
import { fill, linkTo, postsOf } from "../b139t/kit";
import { texts } from "../b19/login";
import { test } from "../consoleErrors";
import { imageOf, milo, openDemo } from "./kit";
import { push } from "./push";

const t = texts.en.ShareKit;

// B-143 (tester): after the two downloads, Copy still puts the full post on the clipboard, each note stays with its own
// button, and the link of a post still opens the campaign page.
test("posts: Copy and the link of a post work after the downloads", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const kit = await openDemo(page, "en");
  await push(page, kit, "square", "en");
  await push(page, kit, "vertical", "en");
  await expect(postsOf(kit)).toHaveCount(6, { timeout: 25_000 });
  const link = linkTo(baseURL, milo);
  const post = postsOf(kit).nth(2);
  await post.getByRole("button", { name: fill(t.copy, { network: "TikTok" }), exact: true }).click();
  const said = fill(t.copied, { network: "TikTok", language: t.languageName.en });
  await expect(post.locator(".share-kit-note")).toHaveText(said);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(standard(facts, link).en[2]);
  await expect(imageOf(kit, "square", "en").note).toHaveText(t.image.square.done);
  await post.getByRole("link").click();
  await expect(page).toHaveURL(link("en", "tiktok"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vaccines for Milo");
});

test("posts: the images download while the posts wait and after they fail", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route("**/en/shelters/demo", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    await held;
    return route.fulfill({ contentType: "text/plain", body: "no answer" });
  });
  const kit = await openDemo(page, "en");
  const state = kit.locator(".share-kit-state");
  await push(page, kit, "square", "en");
  await expect(state).toHaveText(t.wait);
  release();
  await expect(state).toHaveText(t.error);
  await push(page, kit, "vertical", "en");
  await expect(state).toHaveText(t.error);
});
