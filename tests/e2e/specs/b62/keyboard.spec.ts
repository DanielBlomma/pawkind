import { expect } from "@playwright/test";

import { keys } from "../b16/keys";
import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { newShelter, signupForm } from "./signup";

const t = texts.en;

/** B-62 criterion 6: the sign-up works with the keyboard only, from "For shelters" to the dashboard. */
test("a new shelter signs up with the keyboard only", async ({ page }) => {
  const shelter = newShelter();
  const key = keys(page);
  const main = page.getByRole("main");
  await page.goto("/en/shelters");
  await key.press(main.getByRole("link", { name: t.ShelterStart.signUp }));
  await expect(page).toHaveURL("/en/shelters/signup");
  const form = signupForm(page);
  await expect(form.submit).toBeEnabled();
  await key.write(form.name, shelter.name);
  await key.write(form.email, shelter.email);
  await key.write(form.password, shelter.password);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/shelters");
  await expect(main.getByText(t.Shelter.waiting)).toBeVisible();
});
