import { expect, type Page } from "@playwright/test";

import type { CampaignView } from "../../../../apps/web/lib/campaigns";
import { formatMoney } from "../../../../apps/web/lib/money";
import { fill, type Locale, messages, progressText } from "../campaignText";
import { altText } from "./steps";

/** K5: the campaign page shows all its content, and the Donate link is 44 by 44 CSS px or more. */
export async function expectCampaignContent(page: Page, locale: Locale, view: CampaignView) {
  const t = messages(locale).Campaign;
  const { campaign, animal, shelter } = view;
  const main = page.getByRole("main");
  const visible = (text: string) => expect(main.getByText(text, { exact: true })).toBeVisible();
  await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
  await visible(t.demoLabel);
  await expect(main.getByRole("img", { name: altText(locale, view) })).toBeVisible();
  await visible(progressText(locale, campaign.raised, campaign.target));
  await visible(campaign.purpose[locale]);
  await expect(main.getByRole("definition").first()).toBeVisible();
  await expect(main.getByRole("definition")).toHaveText([formatMoney(campaign.target, locale), formatMoney(campaign.raised, locale)]);
  await expect(main.getByRole("definition").last()).toBeVisible();
  await visible(campaign.verification[locale]);
  await visible(campaign.story[locale]);
  await visible(fill(t.shelterText, { shelter: shelter.name, location: messages(locale).Locations[shelter.location] }));
  if (campaign.updates.length === 0) await visible(t.noUpdates);
  for (const update of campaign.updates) await visible(update.text[locale]);

  const donate = main.getByRole("link", { name: fill(t.donate, { animal: animal.name }) });
  await expect(donate).toBeVisible();
  const box = (await donate.boundingBox())!;
  expect(box.width, campaign.id).toBeGreaterThanOrEqual(44);
  expect(box.height, campaign.id).toBeGreaterThanOrEqual(44);
}
