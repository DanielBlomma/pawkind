import { expect, type Page, type Route } from "@playwright/test";

/**
 * Holds each save of the API editor on its way to the web server, from now. The other requests go on. next lets the oldest
 * held save go; free lets all go, now and later.
 */
export async function holdSaves(page: Page) {
  const held: Route[] = [];
  let open = false;
  await page.route("**/shelters/drafts/**", async (route) => {
    if (open || !route.request().headers()["next-action"]) return route.continue();
    held.push(route);
  });
  const arrived = (count: number) => expect.poll(() => held.length).toBe(count);
  const next = async () => held.shift()?.continue();
  async function free() {
    open = true;
    while (held.length > 0) await next();
  }
  return { arrived, next, free };
}
