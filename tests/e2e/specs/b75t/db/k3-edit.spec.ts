import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { visitorSees, newName } from "../../b75/db/visitor";
import { editControls } from "../../b75/edit";
import { apiPage, texts } from "../../b75/shelter";
import { addPerson, agree } from "../../b75/team";
import { test } from "../../consoleErrors";
import { pictures } from "../proof";

const t = texts.en;
const shelter = "island-animal-rescue";

// B-75 criterion 3: a member opens the page from the dashboard, changes the about text and adds a person. A visitor
// sees the person only after the checkbox.
test("a member edits the about text and the team, and the team shows only with consent", async ({ page, browser, request }) => {
  const person = newName("Nurul");
  const about = `Island Animal Rescue cares for the cats and dogs of Penang. ${newName("Run")}`;
  await logIn(page, makeMember(shelter));
  await page.getByRole("link", { name: t.Shelter.editPage }).click();
  await expect(page).toHaveURL(`/en/shelter/${shelter}?edit=1`);
  const edit = editControls(page);
  await edit.about.fill(about);
  await edit.about.blur();
  await expect(page.locator("#edit-about-status")).toHaveText(t.ShelterEdit.saved);
  await visitorSees(browser, shelter, about, true);

  const card = await addPerson(page, "Foster carer", person);
  await page.reload();
  await expect(editControls(page).names.last()).toHaveValue(person);
  await expect(editControls(page).consents.last()).not.toBeChecked();
  expect((await apiPage(request, shelter)).team.map((p) => p.name)).not.toContain(person);
  await visitorSees(browser, shelter, person, false);

  await agree(page, person);
  await visitorSees(browser, shelter, person, true);
  await card.scrollIntoViewIfNeeded();
  await pictures(page, "k3", page.locator("#team"));
});
