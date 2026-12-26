import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../../b19/login";
import { axeInEachTheme } from "../../b62/axe";
import { IP, SCRIPT_UA, label } from "./bot";

/** The reason of a bot of bot(): 8 campaigns and a regular rhythm (its value is 0 to 0.07) are its largest parts. */
const reasons = {
  en: /^Flagged because of: many campaigns \(8\); a very regular rhythm \(0(\.0[1-7])?\)\.$/,
  ms: /^Ditanda kerana: banyak kempen \(8\); rentak yang sangat teratur \(0(\.0[1-7])?\)\.$/,
};

/** The group of flagged sessions on the queue page in the locale. */
export const flaggedGroup = (page: Page, locale: Loc) =>
  page.getByRole("region", { name: texts[locale].Moderation.flagged.title });

/** The queue shows only the bot, with its times, 12 events and its reason; no donor, IP address or user agent. */
export async function expectOnlyBot(page: Page, locale: Loc, bot: string, donor: string) {
  const t = texts[locale].Moderation.flagged;
  await page.goto(`/${locale}/moderation`);
  const item = flaggedGroup(page, locale).locator("li");
  await expect(item).toHaveCount(1);
  await expect(item.getByRole("heading", { level: 3 })).toHaveText(t.session.replace("{session}", label(bot)));
  const at = new RegExp(`^${t.at.replace(/[()]/g, "\\$&").replace("{date}", ".+").replace("{time}", ".+")}$`);
  await expect(item.locator("dd")).toHaveText([at, at, "12", reasons[locale]]);
  const main = page.getByRole("main");
  for (const hidden of [label(donor), IP, SCRIPT_UA, "automation", "python"]) {
    await expect(main).not.toContainText(hidden);
  }
  await axeInEachTheme(page);
}
