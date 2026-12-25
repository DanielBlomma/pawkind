import { expect } from "@playwright/test";

import { notAPhoto } from "../b75/changes";
import type { State } from "./state";

const path = "/shelter/paws-haven-kl?edit=demo";

/** The edit mode of the demo shelter page: a new team card, a saved card, and a refused photo. */
export const shelterPageStates: State[] = [
  {
    name: "a new team card with no name",
    path,
    act: async (page, t) => {
      await page.getByRole("main").getByRole("button", { name: new RegExp(`^${t.ShelterEdit.add}`) }).click();
      await expect(page.getByText(t.ShelterEdit.needName)).toBeVisible();
    },
  },
  {
    name: "a saved team card without consent",
    path,
    act: async (page, t) => {
      const main = page.getByRole("main");
      await main.getByRole("button", { name: new RegExp(`^${t.ShelterEdit.add}`) }).click();
      await main.getByRole("textbox", { name: t.ShelterEdit.role, exact: true }).last().fill("Vet");
      const name = main.getByRole("textbox", { name: t.ShelterEdit.name, exact: true }).last();
      await name.fill("Aminah");
      await name.blur();
      await expect(page.locator(".team-card--edit").last().getByRole("status")).toHaveText(t.ShelterEdit.saved);
      await expect(page.getByText(t.ShelterEdit.hidden).last()).toBeVisible();
    },
  },
  {
    name: "a shelter photo that is not a photo",
    path,
    act: async (page, t) => {
      await page.getByRole("main").getByLabel(t.ShelterEdit.shelterPhoto).setInputFiles(notAPhoto.file);
      await expect(page.getByText(t.ShelterEdit.photoRefused)).toBeVisible();
    },
  },
];
