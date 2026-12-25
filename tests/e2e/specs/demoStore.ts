import type { Page } from "@playwright/test";

/** The localStorage key of the demo store of the web app (apps/web/lib/demo/demoStore.ts). */
export const demoKey = "pawkind-demo";

/** Puts the demo campaigns and demo updates in the demo store before each page load. */
export async function seedDemo(page: Page, campaigns: object[], updates: object[] = []) {
  const value = JSON.stringify({ campaigns, updates });
  await page.addInitScript(([key, text]) => localStorage.setItem(key, text), [demoKey, value] as const);
}

/** Puts the demo data in the demo store of the open page, one time. */
export async function setDemo(page: Page, campaigns: object[], updates: object[] = []) {
  await page.evaluate(([key, text]) => localStorage.setItem(key, text), [demoKey, JSON.stringify({ campaigns, updates })] as const);
}

type Item = { id: string; status: string; reason?: string; parts?: Record<string, string> };

/** The demo data of the page: the campaigns and the updates. */
export const readDemo = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{"campaigns":[],"updates":[]}'), demoKey) as Promise<{ campaigns: Item[]; updates: Item[] }>;

/** Publishes each item of the demo store that waits for review, without the demo moderator queue (specs/b181t uses the queue). */
export async function approveDemo(page: Page) {
  await page.evaluate((key) => {
    const data = JSON.parse(localStorage.getItem(key) ?? '{"campaigns":[],"updates":[]}');
    for (const list of [data.campaigns, data.updates]) for (const item of list) if (item.status === "waiting") item.status = "published";
    localStorage.setItem(key, JSON.stringify(data));
  }, demoKey);
}
