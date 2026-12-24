import { expect } from "@playwright/test";

import { linkTo } from "../kit";
import { followLink, hostsOf } from "../links";
import { test } from "./fixture";
import { published } from "./publish";

const networks = ["facebook", "instagram", "tiktok"];
const locales = ["ms", "ms", "ms", "en", "en", "en"] as const;

// B-139 K4 (tester), a member that writes in ms: a click on each of the 6 links opens the page of the campaign in the
// language of the post, with ?src= of its network and the title of the campaign. All requests go only to the app.
test("k4 member: each post link opens the campaign page with its source tag", async ({ page, baseURL, moderator }) => {
  test.setTimeout(150_000);
  const id = await published(page, moderator);
  const hosts = hostsOf(page);
  await page.goto("/en/shelters");
  const title = (await page.locator(`[id="own-campaign-${id}"]`).textContent())!;
  expect(title).toMatch(/Luna/);
  for (const [index, locale] of locales.entries()) {
    const href = await followLink(page, "/en/shelters", `own-campaign-${id}`, index, locale);
    expect(href).toBe(linkTo(baseURL, id)(locale, networks[index % 3]));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  }
  expect([...hosts]).toEqual([new URL(baseURL!).host]);
});
