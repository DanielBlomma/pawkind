import { expect, type Page } from "@playwright/test";

import { card } from "../b14";
import type { Input } from "./input";
import { newCampaign } from "./newCampaign";

const title = "Help Luna: Eye surgery";

/** TS-2: without login, make a campaign, read the draft, approve and publish it, then publish a progress update. */
export async function shelter(page: Page, use: Input) {
  const main = page.getByRole("main");
  await newCampaign(page, use);
  await use.press(card(page, "Campaign for Luna").getByRole("link", { name: "Edit draft" }));
  await expect(main.getByLabel("Title")).toHaveValue(title);
  await expect(main.getByLabel("What the money is for")).toHaveValue(/RM\s1,500\. .*: Eye surgery$/);
  await use.press(main.getByRole("button", { name: "Preview" }));
  await use.press(main.getByRole("button", { name: "Approve and publish" }));
  await expect(page).toHaveURL("/en/shelters");
  await expect(card(page, title)).toContainText("Status: Published");

  // A new campaign is a preview only (#2366), so the update goes to a published demo campaign.
  const text = "Milo had a check-up. Thank you, donors!";
  await use.press(card(page, "Vaccines for Milo").getByRole("link", { name: "Write update" }));
  await use.write(main.getByLabel("Text of the update"), text);
  await use.press(main.getByRole("button", { name: "Preview" }));
  await use.press(main.getByRole("button", { name: "Approve and publish" }));
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines#updates");
  await expect(main.locator(".campaign-updates > li").first().locator("p")).toHaveText(text);
}
