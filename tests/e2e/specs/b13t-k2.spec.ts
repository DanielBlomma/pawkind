import { expect, test, type Locator } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { proof } from "./b12t-proof";
import { field, openDraft, parts } from "./b13t";

const edits = {
  en: { title: "Clear eyes", story: "Luna came.\nShe naps.", need: "Pills." },
  ms: { title: "Mata jelas", story: "Luna datang.\nDia tidur.", need: "Ubat." },
};
const lines = (a: Locator) => a.locator(".campaign-text").evaluateAll((p) => p.map((x) => (x as HTMLElement).innerText));

// K2: each edit shows live and after the send.
for (const locale of locales) {
  test(`${locale}: K2 each edit shows in the previews`, async ({ page }) => {
    const [t, main, e] = [texts[locale].DraftEditor, page.getByRole("main"), edits[locale]];
    const done = noConsoleErrors(page);
    await openDraft(page, locale);
    for (const part of parts) await field(page, locale, part).fill(e[part]);
    const article = main.getByRole("article");
    await expect(article.getByRole("heading", { level: 2 })).toHaveText(e.title);
    expect(await lines(article)).toEqual([e.need, e.story]);
    await proof(page, locale === "en" ? "k2" : "k2-ms");
    await main.getByRole("button", { name: texts[locale].NewCampaign.save }).click();
    await main.getByRole("listitem").filter({ hasText: e.title }).getByRole("link", { name: t.editLink }).click();
    for (const part of parts) await expect(field(page, locale, part)).toHaveValue(e[part]);
    await field(page, locale, "need").fill(`${e.need} 2`);
    await expect(article).toContainText(`${e.need} 2`);
    await main.getByRole("button", { name: t.send }).click();
    await expect(page).toHaveURL(/shelters\/demo$/);
    const card = main.getByRole("listitem").filter({ hasText: e.title });
    await card.getByRole("link", { name: t.previewLink }).click();
    await expect(article.getByRole("heading", { level: 2 })).toHaveText(e.title);
    expect(await lines(article)).toEqual([`${e.need} 2`, e.story]);
    done();
  });
}
