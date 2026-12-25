import { readFileSync } from "node:fs";

import { expect, type Page } from "@playwright/test";

import { stepText, texts, type Loc } from "../b12t";

export type Kind = "cat" | "dog";

/** A test photo of the photos folder (README.md has the licences). */
export const photo = (name: string) => ({
  name,
  mimeType: "image/jpeg",
  buffer: readFileSync(new URL(`./photos/${name}`, import.meta.url)),
});

/** The parts of the new campaign form in one locale. */
export function form(page: Page, locale: Loc) {
  const t = texts[locale].NewCampaign;
  const main = page.getByRole("main");
  const radio = (kind: Kind) => main.getByRole("radio", { name: t.species[kind], exact: true });
  const hint = main.getByText(t.speciesSuggested, { exact: true });
  const live = main.locator('p[aria-live="polite"]');
  const group = main.getByRole("group", { name: t.speciesLegend });
  const photoInput = main.getByLabel(t.photoLabel);
  return { page, locale, t, main, radio, hint, live, group, photoInput };
}

export type Form = ReturnType<typeof form>;

const hydrated = (element: Element) => Object.keys(element).some((key) => key.startsWith("__reactProps"));

/** Opens the form and waits until React has its handlers on the photo input. */
export async function open(f: Form) {
  await f.page.goto(`/${f.locale}/shelters/new`);
  await expect.poll(() => f.photoInput.evaluate(hydrated)).toBe(true);
}

/** Continue to the given step. */
export async function next(f: Form, step: number) {
  await f.main.getByRole("button", { name: f.t.continue }).click();
  await expect(f.main.locator("h1")).toContainText(stepText(f.locale, step));
}
