import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { milo, standard } from "./expected";
import { kitOf, linkTo, openKit, order } from "./kit";
import { readPosts } from "./read";

// B-139 K1 (tester), demo shelter without login: the seed campaign milo-vaccines has its language en. On the en and the
// ms page, the kit has the 3 en posts first, then the 3 ms posts, each the template text with only the seed facts.
for (const locale of ["en", "ms"] as const) {
  test(`k1 demo /${locale}: 3 posts in English first, then 3 in Bahasa Melayu`, async ({ page, baseURL }) => {
    await page.goto(`/${locale}/shelters/demo`);
    const kit = kitOf(page, "card-milo-vaccines");
    await openKit(kit);
    const posts = await readPosts(kit);
    expect(posts.map(({ group, network, lang }) => ({ group, network, lang }))).toEqual(order(locale, "en"));
    const want = standard(milo, linkTo(baseURL, "milo-vaccines"));
    expect(posts.map((post) => post.text)).toEqual([...want.en, ...want.ms]);
    // Only the care need has a lang of its own: the language of the facts (en), also in the ms posts.
    expect(posts.map((post) => [post.langs, ...post.care])).toEqual(Array(6).fill([1, "en", milo.care]));
  });
}
