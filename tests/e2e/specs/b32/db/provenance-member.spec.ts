import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { seriousAxeIssues } from "../../axeSteps";
import { makeMember } from "../../b19/accounts";
import { locales, logIn, texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { deleteUpdates } from "../db";
import { campaign } from "../donor";
import { provenanceLines, provenancePath } from "../provenance";

// B-32 T3 criteria 2 and 4: a member opens the history from the dashboard and sees the approval, not its text.
for (const locale of locales) {
  test(`${locale}: a member sees the approval of an update in the history`, async ({ page }) => {
    const [t, p] = [texts[locale].Update, texts[locale].Provenance];
    const text = `Bella ate (${randomUUID()}).`;
    const member = makeMember("selangor-stray-care");
    try {
      await logIn(page, member, locale);
      await page.goto(`/${locale}/campaigns/${campaign}/update?dashboard=own`);
      const main = page.getByRole("main");
      await main.getByLabel(t.textLabel).fill(text);
      await main.getByRole("button", { name: t.preview }).click();
      await main.getByRole("button", { name: t.publish }).click();
      await expect(page).toHaveURL(`/${locale}/campaigns/${campaign}#updates`);
      await page.goto(`/${locale}/shelters`);
      const card = main.locator("li.shelter-card").filter({ has: page.locator(`#card-${campaign}`) });
      await card.getByRole("link", { name: p.link }).click();
      await expect(page).toHaveURL(provenancePath(locale, campaign));
      await expect(main.getByRole("heading", { level: 1 })).toHaveText(p.title);
      expect((await provenanceLines(page, locale)).at(-1)).toEqual([p.what.update_approval, p.statuses.approved, p.roles.member]);
      for (const hidden of [text, member.email]) expect(await main.textContent()).not.toContain(hidden);
      expect(await seriousAxeIssues(page)).toEqual([]);
    } finally {
      deleteUpdates(text);
    }
  });
}
