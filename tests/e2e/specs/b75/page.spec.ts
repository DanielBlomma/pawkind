import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { expectCards } from "./cards";
import { apiPage, fill, locales, texts } from "./shelter";

// B-75 criterion 2: the public page of an approved shelter, with the data of the public API.
for (const locale of locales) {
  test(`/${locale}: the shelter page shows the name, place, photo, about text, team and campaigns`, async ({ page, request }) => {
    const t = texts[locale];
    const data = await apiPage(request, "paws-haven-kl");
    expect(data.team.length).toBeGreaterThan(0);
    expect(data.campaigns.length).toBeGreaterThan(0);
    await page.goto(`/${locale}/shelter/paws-haven-kl`);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(data.name);
    await expect(page).toHaveTitle(`${data.name} – ${t.Metadata.title}`);
    const place = t.Locations[data.place as keyof typeof t.Locations];
    await expect(main.getByText(fill(t.ShelterPage.eyebrow, { place }), { exact: true })).toBeVisible();
    await expect(main.getByText(data.about ?? "", { exact: true })).toBeVisible();
    const photo = main.getByRole("img", { name: fill(t.ShelterPage.photoAlt, { name: data.name }) });
    await expect(photo).toBeVisible();
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(main.locator("#team .team-name")).toHaveText(data.team.map((person) => person.name));
    await expect(main.locator("#team .team-role")).toHaveText(data.team.map((person) => person.role));
    await expectCards(main, data, locale);
  });
}
