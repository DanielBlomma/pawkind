import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { openDraft } from "../b13t";
import { test } from "../consoleErrors";

// Fixed labels: the base before B-66 has no message keys for them.
const b66 = {
  en: { hint: "PawKind translates it to", send: "Send to the moderator", place: "Place of your shelter" },
  ms: { hint: "PawKind menterjemahkannya", send: "Hantar kepada moderator", place: "Tempat pusat perlindungan anda" },
};

/** B-66: the demo shelter stays as it was: no language hint, no place step, no send; Approve and publish in the tab. */
for (const locale of locales) {
  test(`${locale}: the demo shelter still approves and publishes in the tab`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    await openDraft(page, locale);
    await expect(main.getByText(b66[locale].hint)).toHaveCount(0);
    await main.getByRole("button", { name: t.DraftEditor.preview }).click();
    await expect(main.getByRole("button", { name: b66[locale].send })).toHaveCount(0);
    await expect(main.getByLabel(b66[locale].place)).toHaveCount(0);
    await main.getByRole("button", { name: t.DraftEditor.approve }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expect(main.getByRole("listitem").filter({ hasText: "Luna" }).first()).toContainText(t.Shelter.status.published);
  });
}
