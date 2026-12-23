import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { test } from "../../consoleErrors";
import { editControls } from "../edit";
import { apiPage, texts } from "../shelter";
import { addPerson, agree } from "../team";
import { newName, visitorSees } from "./visitor";

const t = texts.en;
const person = newName("Aina");
const shelter = "johor-furry-friends";
const about = "We care for the dogs and cats of Johor Bahru.";
const names = async (request: Parameters<typeof apiPage>[0]) => (await apiPage(request, shelter)).team.map((p) => p.name);

// B-75 criterion 3: a member edits the about text and the team on the page, from the dashboard.
test("a member edits the about text and the team, and a person shows only after consent", async ({ page, browser, request }) => {
  await logIn(page, makeMember(shelter));
  await page.getByRole("link", { name: t.Shelter.editPage }).click();
  await expect(page).toHaveURL(`/en/shelter/${shelter}?edit=1`);
  const edit = editControls(page);
  await edit.about.fill(about);
  await edit.about.blur();
  await expect(page.locator("#edit-about-status")).toHaveText(t.ShelterEdit.saved);
  expect((await apiPage(request, shelter)).about).toBe(about);

  const card = await addPerson(page, "Vet nurse", person);
  await card.getByRole("textbox", { name: t.ShelterEdit.text }).fill("Gives the medicine each morning.");
  await card.getByRole("textbox", { name: t.ShelterEdit.text }).blur();
  await expect(card.getByRole("status")).toHaveText(t.ShelterEdit.saved);
  expect(await names(request)).not.toContain(person);
  await visitorSees(browser, shelter, person, false);

  await agree(page, person);
  const shown = (await apiPage(request, shelter)).team.find((other) => other.name === person);
  expect(shown).toMatchObject({ role: "Vet nurse", text: "Gives the medicine each morning.", consent: true });
  await visitorSees(browser, shelter, person, true);
});
