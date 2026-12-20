import { expect } from "@playwright/test";

import { logInModerator, queueItem } from "../b26/moderator";
import { api } from "../b62t/api";
import { test } from "../consoleErrors";
import { expectNoRabbit, openIds, rabbit } from "./rabbit";

/** B-77 K1: no API answer for campaigns and animals has a rabbit, and each animal is a cat or a dog. */
test("K1 the API list and each campaign have no rabbit and only cats and dogs", async ({ request }) => {
  for (const locale of ["en", "ms"]) {
    const list = await request.get(`${api}/campaigns?locale=${locale}`);
    expect(list.status()).toBe(200);
    expect((await list.text()).match(rabbit)).toBeNull();
    const cards = await list.json();
    expect(cards.map((card: { id: string }) => card.id)).toEqual(openIds);
  }
  for (const id of openIds) {
    const one = await request.get(`${api}/campaigns/${id}`);
    expect(one.status(), id).toBe(200);
    expect((await one.text()).match(rabbit), id).toBeNull();
    expect(["cat", "dog"], id).toContain((await one.json()).animal.species);
  }
  const coco = await (await request.get(`${api}/campaigns/coco-food`)).json();
  const putih = await (await request.get(`${api}/campaigns/putih-food`)).json();
  expect([coco.animal.species, coco.animal.image, putih.animal.species, putih.animal.image]).toEqual(["dog", "/demo/dog.svg", "cat", "/demo/cat.svg"]);
});

for (const locale of ["en", "ms"] as const) {
  test(`K1 /${locale}/moderation: Gebu in review has no rabbit`, async ({ page }) => {
    await logInModerator(page, locale);
    const gebu = queueItem(page, locale === "en" ? "Dental care for Gebu" : "Rawatan gigi untuk Gebu");
    await expect(gebu).toBeVisible();
    await expect(gebu).not.toContainText(rabbit);
    await expectNoRabbit(page);
  });
}
