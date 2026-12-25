import { expect, type Page } from "@playwright/test";

import { editControls, openEdit } from "../b75/edit";
import { texts, type Loc } from "../b75/shelter";

/** The edit controls of the member, with the short text of each card. */
export function controls(page: Page, locale: Loc) {
  const text = page.getByRole("main").getByRole("textbox", { name: texts[locale].ShelterEdit.text, exact: true });
  return { ...editControls(page, locale), texts: text };
}

export async function openMember(page: Page, locale: Loc, shelter: string) {
  await openEdit(page, `/${locale}/shelter/${shelter}?edit=1`, locale);
  return controls(page, locale);
}

/** Does the step and waits until the API confirms this one save. */
export async function saved(page: Page, method: "PUT" | "POST" | "DELETE", part: "about" | "team", step: () => Promise<void>) {
  const answer = page.waitForResponse(
    (response) => response.request().method() === method && response.url().includes(`/page/${part}`),
  );
  await step();
  expect((await answer).ok(), `${method} ${part}`).toBe(true);
}
