import { expect } from "@playwright/test";

import { linkTo } from "../kit";
import { followLink, hostsOf } from "../links";
import { test } from "./fixture";
import { published } from "./publish";

const networks = ["facebook", "instagram", "tiktok"];
const locales = ["ms", "ms", "ms", "en", "en", "en"] as const;

// B-139 K4 (tester), a member that writes in ms: a click on each of the 6 links goes to the campaign page of the post
// language with ?src= of its network, and all requests go only to the app. The public page cannot show the text of a
// member campaign before B-66 (one language, publish.ts), so the demo test (k4-demo) proves the content of the page.
test("k4 member: each post link goes to the campaign page with its source tag", async ({ page, baseURL }) => {
  test.setTimeout(150_000);
  const id = await published(page);
  const hosts = hostsOf(page);
  for (const [index, locale] of locales.entries()) {
    const href = await followLink(page, "/en/shelters", `own-campaign-${id}`, index, locale);
    expect(href).toBe(linkTo(baseURL, id)(locale, networks[index % 3]));
  }
  expect([...hosts]).toEqual([new URL(baseURL!).host]);
});
