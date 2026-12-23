import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { pictureURL } from "../../webServers";
import { mapParts } from "./map";

// B-75 criterion 1: the list is the text alternative of the map, and the hero, the heading and the list count the
// same shelters. The picture web app has the fixed seed list (pictureApi.ts), so the counts are known.
const expected = {
  en: {
    hero: "4 shelters · Kuala Lumpur · Selangor · Penang · Johor",
    heading: "Four shelters.One peninsula.",
    map: "Map of Peninsular Malaysia with 4 shelter places. The list next to the map has each shelter.",
    row: ["01", "Island Animal Rescue", "Penang · 5.41°N 100.27°E", "2 campaigns"],
    card: "Now showing · Kuala Lumpur",
  },
  ms: {
    hero: "4 pusat perlindungan · Kuala Lumpur · Selangor · Pulau Pinang · Johor",
    heading: "Empat pusat perlindungan.Satu semenanjung.",
    map: "Peta Semenanjung Malaysia dengan 4 lokasi pusat perlindungan. Senarai di sebelah peta mempunyai setiap pusat perlindungan.",
    row: ["01", "Island Animal Rescue", "Pulau Pinang · 5.41°U 100.27°T", "2 kempen"],
    card: "Kini dipaparkan · Kuala Lumpur",
  },
};

for (const [locale, t] of Object.entries(expected)) {
  test(`/${locale}: the hero, the heading, the map name and the list agree`, async ({ page }) => {
    await page.goto(`${pictureURL}/${locale}`, { waitUntil: "networkidle" });
    const { map, rows } = mapParts(page);
    const hero = page.locator(".hero-bar").getByRole("link", { name: t.hero });
    await expect(map.getByRole("heading", { level: 2 })).toHaveText(t.heading);
    await expect(map.getByRole("group", { name: t.map })).toBeVisible();
    await expect(rows).toHaveCount(4);
    await expect(rows.first()).toHaveText(t.row.join(""));
    await expect(map.locator(".map-card-label")).toHaveText(t.card);
    await hero.click();
    await expect(page).toHaveURL(/#map$/);
    await expect(map).toBeInViewport();
  });
}
