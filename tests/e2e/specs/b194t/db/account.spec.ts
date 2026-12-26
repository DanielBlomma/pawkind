import { expect } from "@playwright/test";

import { test } from "../../b194/member";
import { sql } from "../../b28/db";
import { signUp } from "../../donate/b119/account";
import { newEmail, texts } from "../../donate/b119/donor";
import { pay } from "../pay";
import { openReview } from "../review";
import { heading, main } from "../steps";

// B-194: the donor account on the receipt of a member campaign. "My animals" has the donation and the follow.
for (const locale of ["en", "ms"] as const) {
  test(`/${locale}: an account on the receipt keeps the donation and the follow of a member campaign`, async ({ page, member }) => {
    const { id, title, animal } = locale === "ms" ? member.translated : member.campaign;
    const [t, email] = [texts[locale], newEmail()];
    try {
      await openReview(page, locale, id, animal.name);
      await pay(page, locale, id);
      await signUp(page, email, locale);
      await page.reload();
      await main(page).getByRole("button", { name: t.Donate.follow }).click();
      await expect(main(page).getByRole("button", { name: t.Donate.following })).toHaveAttribute("aria-pressed", "true");
      await page.goto(`/${locale}/my-animals`);
      await expect(page.locator("#donor-donations + ul > li")).toContainText(title);
      const followed = page.locator("#donor-animals + ul > li");
      await expect(followed).toContainText(t.Donor.following);
      await followed.getByRole("link", { name: title }).click();
      await expect(heading(page)).toHaveText(title);
    } finally {
      sql("DELETE FROM donors WHERE email = :email", { email });
    }
  });
}
