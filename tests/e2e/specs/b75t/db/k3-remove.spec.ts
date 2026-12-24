import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { newName, visitorSees } from "../../b75/db/visitor";
import { openEdit } from "../../b75/edit";
import { apiPage } from "../../b75/shelter";
import { addPerson, agree } from "../../b75/team";
import { test } from "../../consoleErrors";

const shelter = "paws-haven-kl";

// B-75 criterion 3: a removed person is gone for a visitor, in the API and after a reload of the edit mode.
test("a removed person is gone for a visitor, in the API and after a reload", async ({ page, browser, request }) => {
  const person = newName("Mei");
  await logIn(page, makeMember(shelter));
  await openEdit(page, `/en/shelter/${shelter}?edit=1`);
  await addPerson(page, "Walker", person);
  await agree(page, person);
  await visitorSees(browser, shelter, person, true);
  await page.getByRole("button", { name: `Remove ${person}`, exact: true }).click();
  await expect(page.locator(`input[value="${person}"]`)).toHaveCount(0);
  await expect.poll(async () => (await apiPage(request, shelter)).team.map((p) => p.name)).not.toContain(person);
  await visitorSees(browser, shelter, person, false);
  await openEdit(page, `/en/shelter/${shelter}?edit=1`);
  await expect(page.locator(`input[value="${person}"]`)).toHaveCount(0);
});
