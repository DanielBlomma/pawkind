import { expect, type Page } from "@playwright/test";

import { editControls } from "./edit";
import { texts } from "./shelter";

const t = texts.en.ShelterEdit;

/** Adds a team card, types the role and the name, and waits for the save. The new card has no consent yet. */
export async function addPerson(page: Page, role: string, name: string) {
  const edit = editControls(page);
  const count = await edit.names.count();
  await edit.add.click();
  await expect(edit.names).toHaveCount(count + 1);
  await expect(edit.names.last()).toBeFocused();
  const card = page.locator(".team-card--edit").last();
  await expect(card.getByRole("status")).toHaveText(t.needName);
  await edit.roles.last().fill(role);
  await edit.names.last().fill(name);
  await edit.names.last().blur();
  await expect(card.getByRole("status")).toHaveText(t.saved);
  await expect(card.getByText(t.hidden)).toBeVisible();
  return card;
}

/** Checks the consent of the card and waits for the save. */
export async function agree(page: Page, name: string) {
  const card = page.locator(".team-card--edit").filter({ has: page.locator(`input[value="${name}"]`) });
  await card.getByRole("checkbox", { name: t.consent }).check();
  await expect(card.getByRole("status")).toHaveText(t.saved);
  await expect(card.getByText(t.hidden)).toHaveCount(0);
  return card;
}
