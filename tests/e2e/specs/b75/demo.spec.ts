import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { editControls, openEdit } from "./edit";
import { apiPage, texts } from "./shelter";
import { addPerson, agree } from "./team";

const t = texts.en;
const about = "Demo about text of this tab only.";

// B-75: the demo shelter edits its page in the browser tab only (#2749).
test("the demo dashboard opens the demo page in edit mode, and the changes stay in the tab", async ({ page, browser, request }) => {
  const before = await apiPage(request, "paws-haven-kl");
  await page.goto("/en/shelters/demo");
  await page.getByRole("link", { name: t.Shelter.editPage }).click();
  await expect(page).toHaveURL("/en/shelter/paws-haven-kl?edit=demo");
  const edit = await openEdit(page, page.url());
  await expect(page.getByText(t.ShelterEdit.demoNote)).toBeVisible();
  await edit.about.fill(about);
  await edit.about.blur();
  await expect(page.locator("#edit-about-status")).toHaveText(t.ShelterEdit.saved);
  await addPerson(page, "Volunteer", "Tab Person");
  await agree(page, "Tab Person");

  // The tab keeps the changes after a reload.
  await page.reload();
  await expect(editControls(page).about).toHaveValue(about);
  await expect(editControls(page).names.last()).toHaveValue("Tab Person");
  await expect(editControls(page).consents.last()).toBeChecked();

  // The API and another visitor get the page of before.
  expect(await apiPage(request, "paws-haven-kl")).toEqual(before);
  const visitor = await browser.newPage();
  await visitor.goto("/en/shelter/paws-haven-kl");
  await expect(visitor.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(visitor.getByText("Tab Person")).toHaveCount(0);
  await expect(visitor.getByText(about)).toHaveCount(0);
  await visitor.close();
});
