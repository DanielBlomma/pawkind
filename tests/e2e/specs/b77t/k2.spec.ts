import { expect } from "@playwright/test";

import { pngPhoto } from "../b12-new-helpers";
import { locales, newCampaign } from "../b12-new-page";
import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { rabbit } from "./rabbit";

/** B-77 K2: the type of animal of a new campaign is only a cat or a dog, in en and in ms. */
for (const locale of locales) {
  test(`K2 /${locale}/shelters/new: the type of animal has only the radios Cat and Dog`, async ({ page }) => {
    const { t, main, heading, step } = newCampaign(page, locale);
    await page.goto(`/${locale}/shelters/new`);
    await main.getByLabel(t.photoLabel).setInputFiles(await pngPhoto(page));
    await main.getByRole("button", { name: t.continue }).click();
    await expect(heading).toContainText(step(2));
    const group = main.getByRole("group", { name: t.speciesLegend });
    await expect(group.getByRole("radio")).toHaveCount(2);
    for (const [index, species] of ["cat", "dog"].entries()) {
      const radio = group.getByRole("radio").nth(index);
      await expect(radio).toHaveAccessibleName(t.species[species as "cat" | "dog"]);
      await expect(radio).toHaveAttribute("value", species);
      await expect(radio).not.toBeChecked();
    }
    await expect(main.locator('input[name="species"]')).toHaveCount(2);
    await expect(group).not.toContainText(rabbit);
    await group.getByRole("radio", { name: t.species.dog }).check();
    await expect(group.getByRole("radio", { name: t.species.dog })).toBeChecked();
    if (locale === "en") await proof(page, "k2");
  });
}
