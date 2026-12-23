import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { test } from "../../consoleErrors";
import { openEdit } from "../edit";
import { texts } from "../shelter";

const t = texts.en.ShelterEdit;

// B-75: the limits of task 1 show near each text, and a change that the API refuses shows a clear error.
test("the limits show near the texts, and a refused change shows a clear error", async ({ page, context }) => {
  await logIn(page, makeMember("selangor-stray-care"));
  const edit = await openEdit(page, "/en/shelter/selangor-stray-care?edit=1");
  await expect(page.locator("#edit-about-limit")).toHaveText("Up to 1,000 characters.");
  await expect(edit.about).toHaveAttribute("maxlength", "1000");
  await expect(edit.names.first()).toHaveAttribute("maxlength", "80");
  await expect(page.getByText(t.personLimits).first()).toBeVisible();

  // The session ends, so the API refuses the change (401).
  await context.clearCookies();
  await edit.about.fill("A text after the logout.");
  await edit.about.blur();
  await expect(page.locator("#edit-about-status")).toHaveText(t.forbidden);
});
