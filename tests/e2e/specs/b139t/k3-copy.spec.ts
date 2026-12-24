import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { liveNotes } from "./ax";
import { milo, standard } from "./expected";
import { fill, kitOf, linkTo, openKit, postsOf, texts } from "./kit";
import { shot } from "./shots";

const heading = "card-milo-vaccines";
const networks = ["Facebook", "Instagram", "TikTok"];
const silent = { role: "status", live: "polite", text: "" };

// B-139 K3 (tester): one mouse click on each Copy button puts the full post on the clipboard, and the polite live region
// of that post (in the accessibility tree) gets the message in the language of the page. The other 5 stay empty.
for (const locale of ["en", "ms"] as const) {
  test(`k3 demo /${locale}: one click copies each post, and its live region says it`, async ({ page, context, baseURL }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const t = texts[locale].ShareKit;
    await page.goto(`/${locale}/shelters/demo`);
    const kit = kitOf(page, heading);
    await openKit(kit);
    expect(await liveNotes(page, heading)).toEqual(Array(6).fill(silent));
    const want = standard(milo, linkTo(baseURL, "milo-vaccines"));
    const posts = [...want.en, ...want.ms];
    for (const [index, text] of posts.entries()) {
      const network = networks[index % 3];
      const post = postsOf(kit).nth(index);
      await post.getByRole("button", { name: fill(t.copy, { network }), exact: true }).click();
      const language = t.languageName[index < 3 ? "en" : "ms"];
      const said = { ...silent, text: fill(t.copied, { network, language }) };
      await expect.poll(() => liveNotes(page, heading)).toEqual(posts.map((_, at) => (at === index ? said : silent)));
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
      await expect(post.locator(".share-kit-text")).toHaveText(text);
      if (index === 0 && locale === "en") await shot(page, "k3", post);
    }
  });
}
