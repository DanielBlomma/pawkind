import { expect } from "@playwright/test";

import { texts } from "../b19/login";
import { test } from "../consoleErrors";
import { openDemo, sizes } from "./kit";
import { push } from "./push";

const t = texts.en.ShareKit;

// B-143 (tester): the images do not need the posts. The held answer is not an answer of the server action, so the kit
// shows its error with no console error.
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
  for (const size of sizes) {
    await push(page, kit, size, "en");
    await expect(state).toHaveText(t.wait);
  }
  release();
  await expect(state).toHaveText(t.error);
  for (const size of sizes) {
    await push(page, kit, size, "en");
    await expect(state).toHaveText(t.error);
  }
});
