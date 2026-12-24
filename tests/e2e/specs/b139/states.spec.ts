import { expect, type Page, type Route } from "@playwright/test";

import { test } from "../consoleErrors";
import { card, posts, texts } from "./kit";

/** Holds or changes the server action calls of the dashboard (POST to the page), for the wait and the error state. */
const routeActions = (page: Page, handle: (route: Route) => Promise<void>) =>
  page.route(
    (url) => url.pathname.endsWith("/shelters/demo"),
    (route) => (route.request().method() === "POST" ? handle(route) : route.fallback()),
  );

// The wait state while the server action is held, and the error state with Try again when its answer is bad.
test("the kit shows the wait, then the error with Try again, then the posts", async ({ page }) => {
  const t = texts.en.ShareKit;
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  let calls = 0;
  await routeActions(page, async (route) => {
    calls += 1;
    if (calls > 1) return route.fallback();
    await held;
    // A body that is not a server action answer: the call rejects, as when the web server does not answer.
    await route.fulfill({ status: 200, contentType: "text/plain", body: "no answer" });
  });
  await page.goto("/en/shelters/demo");
  await card(page).locator("summary").click();
  const status = card(page).locator(".share-kit-state");
  await expect(status).toHaveText(t.wait);
  release();
  await expect(status).toHaveText(t.error);
  await card(page).getByRole("button", { name: t.tryAgain }).click();
  await expect(posts(page)).toHaveCount(6, { timeout: 20_000 });
  await expect(status).toHaveText("");
});
