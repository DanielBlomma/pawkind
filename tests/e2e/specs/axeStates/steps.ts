import type { Page } from "@playwright/test";

/** The server action of the page gets an answer that is not an action answer, as from a broken network. */
export async function breakActions(page: Page, url: RegExp) {
  await page.route(url, (route) =>
    route.request().method() === "POST" ? route.fulfill({ status: 200, body: "no action answer" }) : route.fallback(),
  );
}

/** The browser refuses each new item in the storage from now, as a full or blocked storage does. */
export async function blockStorage(page: Page) {
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("The quota is full", "QuotaExceededError");
    };
  });
}
