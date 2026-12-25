import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { openEdit } from "../../b75/edit";
import { apiPage, texts } from "../../b75/shelter";
import { test } from "../../consoleErrors";
import { expectHero } from "../page";

const shelter = "johor-furry-friends";
const file = new URL("../../../../../apps/web/public/photos/shelters/island-animal-rescue.jpg", import.meta.url).pathname;

// B-75 criterion 3: a new shelter photo of a member shows on the public page for a visitor, from the new photo URL.
test("a new shelter photo shows on the public page for a visitor", async ({ page, browser, request }) => {
  const before = (await apiPage(request, shelter)).photo;
  await logIn(page, makeMember(shelter));
  await openEdit(page, `/en/shelter/${shelter}?edit=1`);
  await page.getByLabel(texts.en.ShelterEdit.shelterPhoto).setInputFiles(file);
  await expect(page.locator("#edit-photo-status")).toHaveText(texts.en.ShelterEdit.saved);
  const data = await apiPage(request, shelter);
  expect(data.photo).not.toBe(before);
  expect(data.photo).toMatch(new RegExp(`^/shelter-pages/${shelter}/photos/`));
  const visitor = await browser.newPage();
  await visitor.goto(`/en/shelter/${shelter}`);
  await expectHero(visitor, "en", data);
  await expect(visitor.locator(".shelter-hero .shelter-photo-demo")).toHaveCount(0);
  await visitor.close();
});
