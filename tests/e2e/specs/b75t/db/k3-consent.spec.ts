import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { loaded, newName, visitorSees } from "../../b75/db/visitor";
import { openEdit } from "../../b75/edit";
import { api, apiPage, texts } from "../../b75/shelter";
import { addPerson, agree } from "../../b75/team";
import { test } from "../../consoleErrors";

const t = texts.en.ShelterEdit;
const shelter = "johor-furry-friends";
const file = new URL("../../../../../apps/web/public/photos/shelters/paws-haven-kl.jpg", import.meta.url).pathname;

// B-75 criterion 3: a person with a photo and consent shows. When the member clears the checkbox, the person and
// the public photo URLs (of the API and of the web app) are gone.
test("clearing the consent hides the person and the public photo URLs", async ({ page, browser, request }) => {
  const person = newName("Siti");
  await logIn(page, makeMember(shelter));
  await openEdit(page, `/en/shelter/${shelter}?edit=1`);
  await addPerson(page, "Groomer", person);
  const card = await agree(page, person);
  await card.getByLabel(t.uploadPhoto).setInputFiles(file);
  await expect(card.locator("[id$=-photo-status]")).toHaveText(t.saved);
  await loaded(card.getByRole("img", { name: `Photo of ${person}` }));
  await visitorSees(browser, shelter, `Photo of ${person}`, true);
  const photo = (await apiPage(request, shelter)).team.find((p) => p.name === person)?.photo ?? "";
  const urls = [`${api}${photo}`, `/api${photo}`];
  for (const url of urls) expect((await request.get(url)).status(), url).toBe(200);

  await card.getByRole("checkbox", { name: t.consent }).uncheck();
  await expect(card.getByRole("status").last()).toHaveText(t.saved);
  await expect(card.getByText(t.hidden)).toBeVisible();
  await visitorSees(browser, shelter, person, false);
  for (const url of urls) expect((await request.get(url)).status(), url).toBe(404);

});
