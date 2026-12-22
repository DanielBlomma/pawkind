import type { BrowserContext, Page } from "@playwright/test";

/** Each request of the browser tabs that is not GET (a server action is a POST). */
export function browserWrites(context: BrowserContext) {
  const writes: string[] = [];
  context.on("request", (request) => {
    if (request.method() !== "GET") writes.push(`${request.method()} ${request.url()}`);
  });
  return writes;
}

/** The storage that a tab can share. */
export const storage = (page: Page) =>
  page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]));
