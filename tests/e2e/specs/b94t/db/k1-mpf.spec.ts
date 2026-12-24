import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { apiPage } from "../../b75/shelter";
import { expectOnePlainJpeg } from "../bytes";
import { file, openOwnPage, shelter, t, uploadShelterPhoto, expectStatus } from "../edit";
import { heroPhoto, near } from "../hero";

const MARIGOLD = [245, 165, 36];
const NAVY = [20, 30, 80];
const CREAM = [250, 240, 220];

// B-94 criterion 1: a camera JPEG with MPF (EXIF orientation 6, a blue hidden second picture) is the new shelter
// photo. The hero shows the upright first picture, and the stored file is one JPEG with no EXIF and no MPF.
test("a camera JPEG with MPF becomes the upright shelter photo", async ({ page, request }) => {
  await openOwnPage(page);
  const answer = await uploadShelterPhoto(page, file("camera-mpf.jpg"));
  expect(answer.status(), await answer.text()).toBe(200);
  await expectStatus(page, t.saved);
  const data = await apiPage(request, shelter);
  expect(data.photo).toMatch(new RegExp(`^/shelter-pages/${shelter}/photos/`));

  const hero = page.getByRole("main").locator(".shelter-hero-photo");
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const shown = await heroPhoto(hero);
    expect(shown.url).toBe(new URL(`/api${data.photo}`, page.url()).href);
    expect(shown.seen, "the hero photo shows").toBe(true);
    expect(shown.size, "upright: portrait").toEqual([400, 600]);
    const colours = near(shown.top, MARIGOLD) && near(shown.mark, NAVY) && near(shown.bottom, CREAM);
    expect(colours, JSON.stringify(shown)).toBe(true);
    await expectOnePlainJpeg(page, shown.url);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `../../.orkestern/bevis/k1-${width}.png`, fullPage: true });
  }
});
