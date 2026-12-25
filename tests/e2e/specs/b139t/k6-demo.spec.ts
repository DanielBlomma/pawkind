import { blockClipboard } from "../b43-tester/stub";
import { test } from "../consoleErrors";
import { noSeriousIssue } from "./axeThemes";
import { fill, kitOf, openKit, postsOf, texts } from "./kit";
import { shot } from "./shots";

// B-139 K6 (tester), demo shelter: no critical or serious axe issue (WCAG 2.2 A and AA) with the kit open, after a copy
// and after a blocked copy, in en and ms, in each theme, at 1280 and 390 px.
for (const locale of ["en", "ms"] as const) {
  for (const blocked of [false, true]) {
    test(`k6 demo /${locale}${blocked ? " blocked" : ""}: no serious axe issue with the kit open`, async ({ page, context }) => {
      test.setTimeout(90_000);
      if (blocked) await blockClipboard(page);
      else await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.goto(`/${locale}/shelters/demo`);
      const kit = kitOf(page, "card-milo-vaccines");
      await openKit(kit);
      const t = texts[locale].ShareKit;
      const network = "TikTok";
      await postsOf(kit).nth(5).getByRole("button", { name: fill(t.copy, { network }), exact: true }).click();
      const message = fill(blocked ? t.blocked : t.copied, { network, language: t.languageName.ms });
      await noSeriousIssue(page, kit, postsOf(kit).nth(5).locator(".share-kit-note"), message);
      if (locale === "ms" && blocked) await shot(page, "k6", kit);
    });
  }
}
