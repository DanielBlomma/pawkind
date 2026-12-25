import { expect } from "@playwright/test";

import { standard } from "../expected";
import { fill, kitOf, linkTo, openKit, order, postsOf, texts } from "../kit";
import { readPosts } from "../read";
import { shot } from "../shots";
import { test } from "./fixture";
import { luna } from "./member";
import { published } from "./publish";

// B-139 K1 (tester), a logged-in member of an approved shelter that writes in ms: on the en dashboard the kit has the 3
// ms posts first, then the 3 en posts. Each is the template text with only the facts of the shelter, and only the care
// need has a lang of its own (ms), also inside the en posts. One click on Copy puts the post on the clipboard.
test("k1 member: 3 posts in Bahasa Melayu first, then 3 in English", async ({ page, context, shelter, baseURL, moderator }) => {
  test.setTimeout(120_000);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const id = await published(page, moderator);
  await page.goto("/en/shelters");
  await expect(page.getByRole("main")).toContainText(shelter.name);
  const kit = kitOf(page, `own-campaign-${id}`);
  await openKit(kit);
  const posts = await readPosts(kit);
  expect(posts.map(({ group, network, lang }) => ({ group, network, lang }))).toEqual(order("en", "ms"));
  const want = standard(luna, linkTo(baseURL, id));
  expect(posts.map((post) => post.text)).toEqual([...want.ms, ...want.en]);
  expect(posts.map((post) => [post.langs, ...post.care])).toEqual(Array(6).fill([1, "ms", luna.care]));
  const t = texts.en.ShareKit;
  await postsOf(kit).nth(3).getByRole("button", { name: fill(t.copy, { network: "Facebook" }), exact: true }).click();
  await expect(postsOf(kit).nth(3).locator(".share-kit-note")).toHaveText(fill(t.copied, { network: "Facebook", language: t.languageName.en }));
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(want.en[0]);
  await shot(page, "k1", kit);
});
