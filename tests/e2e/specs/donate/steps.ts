import { expect, type Page } from "@playwright/test";

/** A uuid as the API gives it: the receipt reference and the idempotency key. */
export const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** The idempotency key in the review URL. Confirm puts it there before it calls the API. */
export async function reviewKey(page: Page) {
  await expect(page).toHaveURL(new RegExp(`/donate/review\\?amount=[^&]+&method=[a-z_]+&key=${uuid}$`));
  return new URL(page.url()).searchParams.get("key")!;
}

/** The receipt reference in the URL of the receipt page. */
export async function receiptRef(page: Page, campaignId = "milo-vaccines") {
  await expect(page).toHaveURL(new RegExp(`/campaigns/${campaignId}/donate/receipt\\?ref=${uuid}$`));
  return new URL(page.url()).searchParams.get("ref")!;
}

/**
 * The server action of Confirm reaches the API, but its answer waits until release(), as on a slow network.
 * It gives the number of Confirm requests too.
 */
export async function holdAnswer(page: Page) {
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  const requests: string[] = [];
  await page.route(/\/donate\/review\?/, async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    requests.push(route.request().url());
    const response = await route.fetch();
    await gate;
    await route.fulfill({ response }).catch(() => {});
  });
  return { release, requests };
}
