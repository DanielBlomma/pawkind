import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { openEdit } from "../../b75/edit";
import { apiPage, texts } from "../../b75/shelter";
import { test } from "../../consoleErrors";

const t = texts.en.ShelterEdit;
const shelter = "selangor-stray-care";

// B-75 criterion 3: the fields take at most 1,000, 80, 80 and 300 characters, and 1,000 characters save.
test("the about text, the name, the role and the short text keep their limits", async ({ page, request }) => {
  const { about: before } = await apiPage(request, shelter);
  await logIn(page, makeMember(shelter));
  const edit = await openEdit(page, `/en/shelter/${shelter}?edit=1`);
  const status = page.locator("#edit-about-status");
  await edit.about.fill("a".repeat(1001));
  await expect(edit.about).toHaveValue("a".repeat(1000));
  await edit.about.blur();
  await expect(status).toHaveText(t.saved);
  expect((await apiPage(request, shelter)).about).toBe("a".repeat(1000));
  await edit.names.first().fill("n".repeat(81));
  await expect(edit.names.first()).toHaveValue("n".repeat(80));
  await expect(edit.roles.first()).toHaveAttribute("maxlength", "80");
  await expect(page.getByRole("textbox", { name: t.text }).first()).toHaveAttribute("maxlength", "300");
  await edit.about.fill(before ?? "");
  await edit.about.blur();
  await expect(status).toHaveText(t.saved);
});
