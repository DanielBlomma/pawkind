import { expect } from "@playwright/test";

import { openEdit } from "../b75/edit";
import { apiPage, texts } from "../b75/shelter";
import { addPerson, agree } from "../b75/team";
import { test } from "../consoleErrors";
import { pictures } from "./proof";

const t = texts.en;
const path = "/en/shelter/paws-haven-kl?edit=demo";

// B-75 criterion 3, the demo shelter (#2749): a second tab, the public page and the API keep the page of before.
test("the demo edits stay in the tab only", async ({ page, context, request }) => {
  const before = await apiPage(request, "paws-haven-kl");
  await page.goto("/en/shelters/demo");
  await page.getByRole("link", { name: t.Shelter.editPage }).click();
  await expect(page).toHaveURL(path);
  const edit = await openEdit(page, path);
  await expect(page.getByText(t.ShelterEdit.demoNote)).toBeVisible();
  await edit.about.fill("Only in this tab.");
  await edit.about.blur();
  await expect(page.locator("#edit-about-status")).toHaveText(t.ShelterEdit.saved);
  await edit.place.selectOption("sabah");
  await expect(page.locator("#edit-place-status")).toHaveText(t.ShelterEdit.saved);
  await addPerson(page, "Volunteer", "Tab Only");
  await agree(page, "Tab Only");
  await page.reload();
  await expect(edit.about).toHaveValue("Only in this tab.");
  await expect(edit.place).toHaveValue("sabah");
  await expect(edit.names.last()).toHaveValue("Tab Only");
  await pictures(page, "k3-demo");

  const second = await context.newPage();
  const other = await openEdit(second, path);
  await expect(other.about).toHaveValue(before.about ?? "");
  await expect(other.place).toHaveValue("kuala-lumpur");
  await expect(second.locator('input[value="Tab Only"]')).toHaveCount(0);
  await second.goto("/en/shelter/paws-haven-kl");
  await expect(second.getByText("Only in this tab.")).toHaveCount(0);
  await expect(second.getByText("Tab Only")).toHaveCount(0);
  expect(await apiPage(request, "paws-haven-kl")).toEqual(before);
});
