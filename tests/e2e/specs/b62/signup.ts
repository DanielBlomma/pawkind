import { randomBytes, randomUUID } from "node:crypto";

import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/** A new shelter with a random name, email and password. */
export function newShelter() {
  const end = randomUUID().slice(0, 8);
  return { name: `Happy Tails ${end}`, email: `e2e-${randomUUID()}@example.org`, password: randomBytes(18).toString("base64url") };
}
export type NewShelter = ReturnType<typeof newShelter>;

/** The three fields and the button of the sign-up page. */
export function signupForm(page: Page, locale: Loc = "en") {
  const t = texts[locale].Signup;
  const main = page.getByRole("main");
  return {
    name: main.getByLabel(t.shelterName, { exact: true }),
    email: main.getByLabel(t.email, { exact: true }),
    password: main.getByLabel(t.password, { exact: true }),
    submit: main.getByRole("button", { name: t.submit }),
  };
}

/** Opens the sign-up page and waits for the hydration: before it, the fields are disabled (#2413). */
export async function openSignup(page: Page, locale: Loc = "en") {
  await page.goto(`/${locale}/shelters/signup`);
  const form = signupForm(page, locale);
  await expect(form.submit).toBeEnabled();
  return form;
}

/** Fills the form on the screen and pushes Sign up. */
export async function submitSignup(form: ReturnType<typeof signupForm>, shelter: NewShelter) {
  await form.name.fill(shelter.name);
  await form.email.fill(shelter.email);
  await form.password.fill(shelter.password);
  await form.submit.click();
}

/** Opens the sign-up page, fills the form and pushes Sign up. */
export async function signUpWith(page: Page, shelter: NewShelter, locale: Loc = "en") {
  await submitSignup(await openSignup(page, locale), shelter);
}
