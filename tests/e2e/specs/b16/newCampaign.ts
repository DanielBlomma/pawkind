import { expect, type Page } from "@playwright/test";

import { pdf, photo } from "../b12t";
import { messages, type Locale } from "../campaignText";
import type { Input } from "./input";
import { expectSaved } from "../b180/saved";

/** TS-2 steps 1 and 2: from "For shelters", make a campaign with a photo, the facts and an evidence file. */
export async function newCampaign(page: Page, use: Input, locale: Locale) {
  const { Nav, ShelterStart, Shelter, NewCampaign } = messages(locale);
  const main = page.getByRole("main");
  await page.goto(`/${locale}`);
  await use.press(page.getByRole("navigation").getByRole("link", { name: Nav.shelters }));
  await use.press(main.getByRole("link", { name: ShelterStart.tryDemo }));
  await expect(main.getByText(Shelter.noLogin)).toBeVisible();
  await use.press(main.getByRole("link", { name: NewCampaign.title }));
  await use.file(main.getByLabel(NewCampaign.photoLabel), await photo(page));
  await expect(main.getByRole("img", { name: NewCampaign.photoPreview })).toBeVisible();
  await use.press(main.getByRole("button", { name: NewCampaign.continue }));
  await use.write(main.getByLabel(NewCampaign.animalNameLabel), "Luna");
  await use.pick(main.getByRole("radio", { name: NewCampaign.species.cat }));
  await use.write(main.getByLabel(NewCampaign.careNeedLabel), "Eye surgery");
  await use.write(main.getByLabel(NewCampaign.targetLabel), "1500");
  await use.file(main.getByLabel(NewCampaign.evidenceLabel), pdf);
  await use.press(main.getByRole("button", { name: NewCampaign.continue }));
  await expectSaved(page, locale);
  await use.press(main.getByRole("link", { name: NewCampaign.cancel }));
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
}
