import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { locales, logIn, texts } from "../../b19/login";
import { provenancePath } from "../../b32/provenance";
import { axeInEachTheme } from "../../b62/axe";
import { test } from "../../consoleErrors";
import { big, noSideScroll, tabTo } from "../a11y";
import { call, cookieOf, newDraft, own } from "../api";
import { draftDone } from "../draftDone";
import { logInLink } from "../noAccess";
import { drop } from "../records";
import { watchedPage } from "../watched";

// B-32, the new page: axe in each theme, keyboard focus, 44×44 controls and no side scroll at 1280 and 390 px.
for (const locale of locales) {
  test(`${locale}: the history page and its no-access page are accessible`, async ({ page, browser, request }) => {
    const p = texts[locale].Provenance;
    await logIn(page, makeMember("selangor-stray-care"), locale);
    const member = await cookieOf(page);
    const slug = await newDraft(request, member, "Eye check.", "a.pdf");
    const { page: donor, noErrors } = await watchedPage(browser);
    try {
      await draftDone(request, member, slug);
      expect((await call(request, `${own(slug)}/publish`, member, { revision: 1 })).status).toBe(200);
      for (const width of [1280, 390]) {
        for (const viewer of [page, donor]) {
          await viewer.setViewportSize({ width, height: 900 });
          await viewer.goto(provenancePath(locale, slug));
          await noSideScroll(viewer);
          await axeInEachTheme(viewer);
        }
        await expect(page.locator("ol.provenance-list > li")).toHaveCount(2);
        const back = page.getByRole("main").getByRole("link", { name: p.backToDashboard });
        await tabTo(page, back);
        await big(back);
        await tabTo(donor, logInLink(donor, locale));
        await big(logInLink(donor, locale));
      }
      noErrors();
    } finally {
      drop(slug);
    }
  });
}
