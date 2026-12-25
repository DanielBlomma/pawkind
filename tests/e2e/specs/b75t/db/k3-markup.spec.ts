import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { openEdit } from "../../b75/edit";
import { apiPage, texts } from "../../b75/shelter";
import { test } from "../../consoleErrors";

const shelter = "selangor-stray-care";
const markup = '<img src=x onerror="document.title=1"> <b>Bold</b>';

// B-75 criterion 3: an about text with markup shows as text for a visitor. An empty about text removes it.
test("an about text with markup is only text, and an empty about text removes it", async ({ page, browser, request }) => {
  const { about: before } = await apiPage(request, shelter);
  await logIn(page, makeMember(shelter));
  const edit = await openEdit(page, `/en/shelter/${shelter}?edit=1`);
  await edit.about.fill(markup);
  await edit.about.blur();
  await expect(page.locator("#edit-about-status")).toHaveText(texts.en.ShelterEdit.saved);
  const visitor = await browser.newPage();
  await visitor.goto(`/en/shelter/${shelter}`);
  await expect(visitor.locator(".shelter-about")).toHaveText(markup);
  await expect(visitor.locator(".shelter-about img, .shelter-about b")).toHaveCount(0);
  await edit.about.fill("");
  await edit.about.blur();
  await expect(page.locator("#edit-about-status")).toHaveText(texts.en.ShelterEdit.saved);
  expect((await apiPage(request, shelter)).about).toBeNull();
  await visitor.reload();
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText("Selangor Stray Care");
  await expect(visitor.locator(".shelter-about")).toHaveCount(0);
  await visitor.close();
  await edit.about.fill(before ?? "");
  await edit.about.blur();
  await expect(page.locator("#edit-about-status")).toHaveText(texts.en.ShelterEdit.saved);
});
