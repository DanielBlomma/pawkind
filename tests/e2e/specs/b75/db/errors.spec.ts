import { expect, test } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { consoleErrors } from "../../consoleErrors";
import { openEdit } from "../edit";
import { texts } from "../shelter";

const t = texts.en.ShelterEdit;
const about = "/api/shelters/selangor-stray-care/page/about";

// B-75: the limits of task 1 show near each text, and a change that the API refuses shows a clear error.
// The refused request gives the one Chromium console message of a 401; each other console error fails the test.
test("the limits show near the texts, and a refused change shows a clear error", async ({ page, context, baseURL }) => {
  const errors = consoleErrors(page);
  await logIn(page, makeMember("selangor-stray-care"));
  const edit = await openEdit(page, "/en/shelter/selangor-stray-care?edit=1");
  await expect(page.locator("#edit-about-limit")).toHaveText("Up to 1,000 characters.");
  await expect(edit.about).toHaveAttribute("maxlength", "1000");
  await expect(edit.names.first()).toHaveAttribute("maxlength", "80");
  await expect(page.getByText(t.personLimits).first()).toBeVisible();

  // The session ends, so the API refuses the change (401).
  await context.clearCookies();
  await edit.about.fill("A text after the logout.");
  const answer = page.waitForResponse((response) => response.url().endsWith(about));
  await edit.about.blur();
  expect((await answer).status()).toBe(401);
  await expect(page.locator("#edit-about-status")).toHaveText(t.forbidden);
  const expected = `Failed to load resource: the server responded with a status of 401 (Unauthorized) ${baseURL}${about}`;
  expect(errors()).toEqual([expected]);
});
