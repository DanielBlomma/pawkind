import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { rm } from "../receipt/helpers";
import { signUp } from "./account";
import { donate, newEmail, newestUpdate, texts } from "./donor";

for (const locale of ["en", "ms"] as const) {
  test(`${locale}: an account on the receipt keeps the receipt and the follow, and My animals shows them`, async ({ page }) => {
    const t = texts[locale];
    await donate(page, locale);
    await page.locator(".donate-follow button").click();
    await signUp(page, newEmail(), locale);
    // The follow is now in the account, and the header links My animals.
    await expect(page.locator(".donate-follow button")).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("navigation").getByRole("link", { name: t.Nav.myAnimals }).click();
    await expect(page).toHaveURL(`/${locale}/my-animals`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Nav.myAnimals);

    const animal = page.locator("#donor-animals + ul > li");
    await expect(animal).toHaveCount(1);
    const name = locale === "en" ? "Vaccines for Milo" : "Vaksin untuk Milo";
    const link = animal.getByRole("link", { name });
    await expect(link).toHaveAttribute("href", `/${locale}/campaigns/milo-vaccines`);
    await expect(animal).toContainText(t.Donor.following);
    await expect(animal.locator(".campaign-update-text")).toHaveText(await newestUpdate(page, "milo-vaccines", locale));

    const donation = page.locator("#donor-donations + ul > li");
    await expect(donation).toHaveCount(1);
    await expect(donation).toContainText(`${rm("20")} ${locale === "en" ? "to" : "untuk"} ${name}`);
    await expect(donation.locator(".demo-label")).toHaveText(t.Donor.simulated);
    await link.click();
    await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines`);
  });
}
