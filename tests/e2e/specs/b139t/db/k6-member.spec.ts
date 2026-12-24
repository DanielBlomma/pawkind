import { noSeriousIssue } from "../axeThemes";
import { fill, kitOf, openKit, postsOf, texts } from "../kit";
import { test } from "./fixture";
import { published } from "./publish";

// B-139 K6 (tester), a member that writes in ms: no critical or serious axe issue with the ready kit open after a copy,
// on the en and the ms dashboard, in each theme, at 1280 and 390 px.
test("k6 member: no serious axe issue with the ready kit in en and ms", async ({ page, context, moderator }) => {
  test.setTimeout(240_000);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const id = await published(page, moderator);
  for (const locale of ["en", "ms"] as const) {
    await page.goto(`/${locale}/shelters`);
    const kit = kitOf(page, `own-campaign-${id}`);
    await openKit(kit);
    const t = texts[locale].ShareKit;
    const network = "Instagram";
    await postsOf(kit).nth(1).getByRole("button", { name: fill(t.copy, { network }), exact: true }).click();
    const message = fill(t.copied, { network, language: t.languageName.ms });
    await noSeriousIssue(page, kit, postsOf(kit).nth(1).locator(".share-kit-note"), message);
  }
});
