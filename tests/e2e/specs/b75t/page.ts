import { expect, type Page } from "@playwright/test";

import { fill, texts, type Loc, type PageData } from "../b75/shelter";

/** The hero of the page: name, place, about text, and the shelter photo of the API that the browser can show. */
export async function expectHero(page: Page, locale: Loc, data: PageData) {
  const t = texts[locale];
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(data.name);
  const place = t.Locations[data.place as keyof typeof t.Locations];
  await expect(main.locator(".shelter-eyebrow")).toHaveText(fill(t.ShelterPage.eyebrow, { place }));
  await expect(main.locator(".shelter-about")).toHaveText(data.about ?? "");
  const photo = main.locator(".shelter-hero-photo");
  await expect(photo).toHaveCSS("background-image", `url("${new URL(data.photo ?? "", page.url()).href}")`);
  const width = await photo.evaluate(async (el) => {
    const image = new Image();
    image.src = getComputedStyle(el).backgroundImage.slice(5, -2);
    await image.decode();
    return image.naturalWidth;
  });
  expect(width, "the photo shows").toBeGreaterThan(0);
}

/** The team of the page is the public team of the API: only persons with consent, in its sequence. */
export async function expectTeam(page: Page, data: PageData) {
  const team = page.locator("#team");
  expect(data.team.every((person) => person.consent)).toBe(true);
  await expect(team.locator(".team-name")).toHaveText(data.team.map((person) => person.name));
  await expect(team.locator(".team-role")).toHaveText(data.team.map((person) => person.role));
}
