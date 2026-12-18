import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { makeMember } from "./accounts";
import { openLogin } from "./login";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

/** B-19 criterion 4: the login page allows paste and password managers. */
test("the fields have the input purpose of a login, and a pasted email and password log in", async ({ page }) => {
  const account = makeMember("selangor-stray-care");
  const form = await openLogin(page);
  // The values that browsers and password managers use to find and fill a login form.
  await expect(form.email).toHaveAttribute("type", "email");
  await expect(form.email).toHaveAttribute("autocomplete", "username");
  await expect(form.email).toHaveAttribute("name", "email");
  await expect(form.password).toHaveAttribute("type", "password");
  await expect(form.password).toHaveAttribute("autocomplete", "current-password");
  await expect(form.password).toHaveAttribute("name", "password");

  for (const [field, value] of [[form.email, account.email], [form.password, account.password]] as const) {
    await page.evaluate((text) => navigator.clipboard.writeText(text), value);
    await field.focus();
    await page.keyboard.press("ControlOrMeta+V");
    await expect(field).toHaveValue(value);
  }
  await form.submit.click();
  await expect(page).toHaveURL("/en/shelters");
  await expect(page.getByText("Selangor Stray Care, Selangor")).toBeVisible();
});
