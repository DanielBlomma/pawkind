import { expect } from "@playwright/test";

import { seeAllCards } from "../seeAll";
import type { State } from "./state";

/** The actions of Discover: a type-of-help chip, a chip that waits for its answer, See all, and a map row. */
export const discoverStates: State[] = [
  {
    name: "a selected type of help",
    path: "",
    act: async (page, t) => {
      const group = page.getByRole("group", { name: t.Browse.causeLabel });
      await group.getByRole("button", { name: new RegExp(t.Causes.medical) }).click();
      await expect(group.getByRole("button", { pressed: true })).toContainText(t.Causes.medical);
    },
  },
  {
    name: "a type of help that waits for the answer",
    path: "",
    act: async (page, t) => {
      // The answer of the list never comes in this test, so the page stays in the wait state.
      await page.route(/\/(en|ms)$/, (route) => (route.request().method() === "POST" ? undefined : route.fallback()));
      const group = page.getByRole("group", { name: t.Browse.causeLabel });
      await group.getByRole("button", { name: new RegExp(t.Causes.food) }).click();
      await expect(page.locator(".list-see-all")).toBeDisabled();
    },
    holds: true,
  },
  {
    name: "all campaigns after See all",
    path: "",
    act: async (page) => {
      await seeAllCards(page);
      await expect(page.locator(".browse-list > li").nth(4)).toBeVisible();
    },
  },
  {
    name: "the second shelter on the map",
    path: "",
    act: async (page) => {
      const row = page.locator("button.map-row").nth(1);
      await row.click();
      await expect(row).toHaveAttribute("aria-pressed", "true");
    },
  },
];
