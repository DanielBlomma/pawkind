import { expect, type Page } from "@playwright/test";

import { kitOf, openKit, postsOf, type Loc } from "./kit";

const social = /facebook|instagram|tiktok|fbcdn|fbsbx|cdninstagram|ttwstatic|byteoversea/i;

/** Records the host of each request of the page, from now on. The host of a blob: URL (an image preview) is its origin. */
export function hostsOf(page: Page) {
  const hosts = new Set<string>();
  page.on("request", (request) => void hosts.add(new URL(new URL(request.url()).origin).host));
  return hosts;
}

/**
 * Opens the dashboard and the kit, clicks the link of post `index`, and checks the campaign page: the exact URL with the
 * source tag, the lang of the page (locale), a h1, and no script or frame of a social network. Gives the link.
 */
export async function followLink(page: Page, dashboard: string, heading: string, index: number, locale: Loc) {
  await page.goto(dashboard);
  const kit = kitOf(page, heading);
  await openKit(kit);
  const link = postsOf(kit).nth(index).locator(".share-kit-text a");
  const href = (await link.getAttribute("href"))!;
  await expect(link).toHaveText(href);
  await link.click();
  await expect(page).toHaveURL(href);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // The campaign page, not the "not found" page (it also has a h1).
  expect((await page.request.get(href)).status()).toBe(200);
  const sources = await page.locator("script[src], iframe[src], link[href]").evaluateAll((all) =>
    all.map((element) => element.getAttribute("src") ?? element.getAttribute("href") ?? ""),
  );
  expect(sources.filter((source) => social.test(new URL(source, page.url()).host))).toEqual([]);
  return href;
}
