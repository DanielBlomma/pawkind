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
    // The eyebrow has the place and its coordinates (Kuala Lumpur), as the map rows.
    const coords = fill(t.DiscoverMap.coords, { lat: "3.14", lon: "101.69" });
    const place = `${t.Locations[data.place as keyof typeof t.Locations]} · ${coords}`;
    await expect(main.getByText(fill(t.ShelterPage.eyebrow, { place }), { exact: true })).toBeVisible();
    await expect(main.getByText(data.about ?? "", { exact: true })).toBeVisible();
    // The shelter photo is the CSS image behind the hero, with the Demo label of a demo photo.
    await expect(main.locator(".shelter-hero-photo")).toHaveCSS("background-image", new RegExp(data.photo ?? "none"));
    expect((await request.get(data.photo ?? "")).headers()["content-type"]).toBe("image/jpeg");
    await expect(main.locator(".shelter-hero .demo-tag")).toHaveText(t.ShelterPage.demoLabel);
    await expect(main.locator("#team .team-name")).toHaveText(data.team.map((person) => person.name));
    await expect(main.locator("#team .team-role")).toHaveText(data.team.map((person) => person.role));
    await expectCards(main, data, locale);
  });
}
