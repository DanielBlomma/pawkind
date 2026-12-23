import { expect } from "@playwright/test";

import { newShelter } from "../b62/signup";
import { api } from "../b62t/api";
import { approve } from "../b62t/review";
import { test } from "../consoleErrors";
import { mapParts } from "./map";

// B-75 criterion 1: a new approved shelter with no place is in the list, with its campaign count, but not on the
// map. The hero counts it, the same as the rows.
test("a new approved shelter with no place is a row with no place and no dot", async ({ page, request }) => {
  const shelter = newShelter();
  const data = { shelter_name: shelter.name, email: shelter.email, password: shelter.password };
  const answer = await request.post(`${api}/auth/signup`, { data });
  expect(answer.status()).toBe(201);
  approve((await answer.json()).shelter_id);
  await page.goto("/en", { waitUntil: "networkidle" });
  const { dots, rows, map } = mapParts(page);
  const added = map.locator(".map-row", { hasText: shelter.name });
  await expect(added).toHaveText(new RegExp(`^\\d+${shelter.name}0 campaigns$`));
  await expect(added.locator(".map-row-place")).toHaveCount(0);
  await expect(dots).toHaveCount(4);
  await expect(dots.filter({ hasText: shelter.name })).toHaveCount(0);
  const hero = await page.locator(".hero-shelters").textContent();
  expect(Number(/^(\d+) shelters/.exec(hero ?? "")?.[1])).toBe(await rows.count());
  await added.click();
  await expect(map.locator(".map-card-name")).toHaveText(shelter.name);
  await expect(map.locator(".map-card-label")).toHaveText("Now showing");
  await expect(map.locator(".map-card-none")).toHaveText("No open campaigns now.");
});
