import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { test } from "../../consoleErrors";
import { openEdit } from "../edit";
import { apiPage, texts } from "../shelter";
import { addPerson, agree } from "../team";
import { loaded, newName, visitorSees } from "./visitor";

const t = texts.en.ShelterEdit;
const person = newName("Hafiz");
const shelter = "selangor-stray-care";
const file = new URL("../../../../../apps/web/public/photos/shelters/paws-haven-kl.jpg", import.meta.url).pathname;

// B-75: a member uploads a photo to a card and a photo for the shelter, and removes a card.
test("a member uploads the photos, and removes a team card", async ({ page, browser, request }) => {
  await logIn(page, makeMember(shelter));
  await openEdit(page, `/en/shelter/${shelter}?edit=1`);
  await addPerson(page, "Driver", person);
  const card = await agree(page, person);
  await card.getByLabel(t.uploadPhoto).setInputFiles(file);
  await expect(card.locator("[id$=-photo-status]")).toHaveText(t.saved);
  await loaded(card.getByRole("img", { name: `Photo of ${person}` }));
  await visitorSees(browser, shelter, `Photo of ${person}`, true);

  await page.getByLabel(t.shelterPhoto).setInputFiles(file);
  await expect(page.locator("#edit-photo-status")).toHaveText(t.saved);
  const photo = (await apiPage(request, shelter)).photo;
  expect(photo).toMatch(/^\/shelter-pages\/selangor-stray-care\/photos\//);

  await page.getByRole("button", { name: `Remove ${person}`, exact: true }).click();
  await expect(page.locator(`input[value="${person}"]`)).toHaveCount(0);
  await expect.poll(async () => (await apiPage(request, shelter)).team.map((p) => p.name)).not.toContain(person);
});
