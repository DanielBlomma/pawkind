import { expect, test } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { newName } from "../../b75/db/visitor";
import { openEdit } from "../../b75/edit";
import { apiPage, texts } from "../../b75/shelter";
import { addPerson } from "../../b75/team";
import { consoleErrors } from "../../consoleErrors";

const t = texts.en.ShelterEdit;
const shelter = "paws-haven-kl";
const notAPhoto = { name: "a.png", mimeType: "image/png", buffer: Buffer.from("not a photo") };

// B-75 criterion 3: a file that is not a photo shows the photo error and changes no photo. The console has only the
// two native messages of the two 422 answers.
test("a file that is not a photo shows the photo error for a card and for the shelter", async ({ page, request }) => {
  const person = newName("Daniel");
  const errors = consoleErrors(page);
  await logIn(page, makeMember(shelter));
  await openEdit(page, `/en/shelter/${shelter}?edit=1`);
  const card = await addPerson(page, "Cleaner", person);
  await card.getByLabel(t.uploadPhoto).setInputFiles(notAPhoto);
  await expect(card.locator("[id$=-photo-status]")).toHaveText(t.photoRefused);
  await page.getByLabel(t.shelterPhoto).setInputFiles(notAPhoto);
  await expect(page.locator("#edit-photo-status")).toHaveText(t.photoRefused);
  const own = await page.request.get(`/api/shelters/${shelter}/page`);
  expect(own.status()).toBe(200);
  expect((await own.json()).team.find((p: { name: string }) => p.name === person)?.photo).toBeNull();
  expect((await apiPage(request, shelter)).photo).toBe("/photos/shelters/paws-haven-kl.jpg");
  expect(errors().map((e) => /status of (\d+) .*\/photo$/.exec(e)?.[1])).toEqual(["422", "422"]);
});
