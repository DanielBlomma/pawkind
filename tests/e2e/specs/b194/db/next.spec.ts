import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../member";
import { pay } from "../pay";

// B-194: the next steps on the receipt of a member campaign: Follow keeps the animal id of the API, and Sponsor opens.
for (const locale of ["en", "ms"] as const) {
  test(`/${locale}: Follow and Sponsor work on the receipt of a member campaign`, async ({ page, member }) => {
    const t = texts[locale];
    const { id, animal } = member.campaign;
    const main = page.getByRole("main");
    await page.goto(`/${locale}/campaigns/${id}/donate/review?amount=20`);
    await pay(page, locale, id);
    await main.getByRole("button", { name: t.Donate.follow }).click();
    await expect(main.getByRole("button", { name: t.Donate.following })).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBe(JSON.stringify([animal.id]));

    await main.getByRole("link", { name: t.Donate.sponsor, exact: true }).click();
    await expect(page).toHaveURL(`/${locale}/campaigns/${id}/sponsor`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Sponsor.title.replace("{animal}", animal.name));
    expect((await page.reload())?.status()).toBe(200);
    await main.getByRole("link", { name: t.Sponsor.backToCampaign }).click();
    await expect(page).toHaveURL(`/${locale}/campaigns/${id}`);
  });
}
