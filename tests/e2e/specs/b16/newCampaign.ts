import { expect, type Page } from "@playwright/test";

import { pdf, photo } from "../b12t";
import type { Input } from "./input";

/** TS-2 steps 1 and 2: from "For shelters", make a campaign with a photo, the facts and an evidence file. */
export async function newCampaign(page: Page, use: Input) {
  const main = page.getByRole("main");
  await page.goto("/en");
  await use.press(page.getByRole("navigation").getByRole("link", { name: "For shelters" }));
  await use.press(main.getByRole("link", { name: "Try the demo shelter" }));
  await expect(main.getByText("You do not need to log in.")).toBeVisible();
  await use.press(main.getByRole("link", { name: "New campaign" }));
  await use.file(main.getByLabel("Photo of the animal"), await photo(page));
  await expect(main.getByRole("img", { name: "Preview of your photo" })).toBeVisible();
  await use.press(main.getByRole("button", { name: "Continue" }));
  await use.write(main.getByLabel("Name of the animal"), "Luna");
  await use.pick(main.getByRole("radio", { name: "Cat" }));
  await use.write(main.getByLabel("Care need"), "Eye surgery");
  await use.write(main.getByLabel("Funding target in RM"), "1500");
  await use.file(main.getByLabel("Evidence of the need"), pdf);
  await use.press(main.getByRole("button", { name: "Continue" }));
  await use.press(main.getByRole("button", { name: "Save as draft" }));
  await expect(page).toHaveURL("/en/shelters/demo");
}
