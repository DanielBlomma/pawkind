import { expect } from "@playwright/test";

import { modelApp } from "../../b71t/model";
import { dropShelter } from "../../b139t/db/drop";
import { discoverCard } from "../../b66/public";
import { newShelter } from "../../b62/signup";
import { test } from "../../b194t/published";
import { expectLabel } from "../look";
import { publishAge } from "../flow";

// B-237 criterion 2: a member types the age in the form, and a visitor with no login sees the label of that age.
test.use({ baseURL: modelApp });
const typed = [["ms", "  2 Tahun ", true], ["en", "2 years old", true], ["en", "2-3 years", false], ["ms", "", false]] as const;
for (const [locale, age, label] of typed) {
  test(`/${locale}: a cat with the typed age "${age}" ${label ? "has" : "does not have"} the label`, async ({ browser, page, moderator }) => {
    test.setTimeout(150_000);
    const shelter = newShelter();
    const title = `Luna ${Date.now()}`;
    try {
      const id = await publishAge(browser, locale, shelter, moderator, title, age);
      const card = await discoverCard(page, locale, id);
      await expect(card.getByRole("heading", { name: title })).toBeVisible();
      await expectLabel(card, locale, label, age);
      await card.getByRole("link", { name: title }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expectLabel(page.getByRole("main"), locale, label, age);
    } finally {
      dropShelter(shelter.email);
    }
  });
}
