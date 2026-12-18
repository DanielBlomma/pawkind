import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { newShelter, openSignup } from "./signup";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

/** B-62 criterion 6: the password field allows paste, and the fields have the input purpose of a new account. */
test("a pasted password signs up, and the fields tell password managers that this is a new account", async ({ page }) => {
  const shelter = newShelter();
  const form = await openSignup(page);
  await expect(form.name).toHaveAttribute("autocomplete", "organization");
  await expect(form.email).toHaveAttribute("autocomplete", "username");
  await expect(form.password).toHaveAttribute("autocomplete", "new-password");
  await form.name.fill(shelter.name);
  await form.email.fill(shelter.email);
  await page.evaluate((text) => navigator.clipboard.writeText(text), shelter.password);
  await form.password.focus();
  await page.keyboard.press("ControlOrMeta+V");
  await expect(form.password).toHaveValue(shelter.password);
  await form.submit.click();
  await expect(page).toHaveURL("/en/shelters");
  await expect(page.getByRole("main").getByText(shelter.name, { exact: true })).toBeVisible();
});
