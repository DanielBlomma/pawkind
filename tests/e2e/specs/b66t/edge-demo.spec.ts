import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { openDraft } from "../b13t";
import { test } from "../consoleErrors";

// Fixed labels: the base before B-66 has no message keys for them.
const b66 = {
  en: { hint: "PawKind translates it to", place: "Place of your shelter" },
  ms: { hint: "PawKind menterjemahkannya", place: "Tempat pusat perlindungan anda" },
};

/** B-66 and B-181: the demo shelter has no language hint and no place step; it sends to the demo moderator. */
for (const locale of locales) {
  test(`${locale}: the demo shelter sends to the demo moderator, with no language hint and no place`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    await openDraft(page, locale);
    await expect(main.getByText(b66[locale].hint)).toHaveCount(0);
    await main.getByRole("button", { name: t.DraftEditor.preview }).click();
    await expect(main.getByLabel(b66[locale].place)).toHaveCount(0);
    await main.getByRole("button", { name: t.DraftEditor.send }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expect(main.getByRole("listitem").filter({ hasText: "Luna" }).first()).toContainText(t.Shelter.status.waiting);
  });
}
