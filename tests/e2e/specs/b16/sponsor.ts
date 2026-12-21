import { expect, type Page } from "@playwright/test";

import { messages, type Locale } from "../campaignText";
import { uuid } from "../donate/steps";
import type { Input } from "./input";
import { impact } from "./impact";
import { journeyText } from "./journeyText";
import { row } from "./row";

/** TS-3: without login, give RM 500 to two medical care campaigns, then open the impact view. */
export async function sponsor(page: Page, use: Input, locale: Locale) {
  const { Nav, Browse, Causes, Sponsors, Donate } = messages(locale);
  const { milo, bella } = journeyText[locale];
  const picks = [[milo, "Paws Haven KL"], [bella, "Selangor Stray Care"]];
  const main = page.getByRole("main");
  await page.goto(`/${locale}`);
  await use.press(page.getByRole("navigation").getByRole("link", { name: Nav.sponsors }));
  // Wait, because the home page has the same filter.
  await expect(page).toHaveURL(`/${locale}/sponsors`);
  await use.choose(main.getByRole("combobox", { name: Browse.causeLabel }), Causes.medical);
  await expect(main.getByRole("checkbox")).toHaveCount(3);
  for (const [name] of picks) await use.press(main.getByRole("checkbox", { name }));
  await use.write(main.getByRole("textbox", { name: Sponsors.amountLabel }), "500");
  await use.press(main.getByRole("button", { name: Donate.continue }));

  await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors/review\\?`));
  for (const [name, shelter] of picks) await expect(row(page, `${name} – ${shelter}`)).toHaveText("RM 250");
  await use.press(main.getByRole("button", { name: Sponsors.confirm }));

  await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors/confirmation\\?ref=${uuid}$`));
  await expect(row(page, Sponsors.payment)).toHaveText(Sponsors.simulatedLabel);
  await expect(row(page, Sponsors.total)).toHaveText("RM 500");
  await use.press(main.getByRole("link", { name: Sponsors.openDashboard }));

  await impact(page, picks, locale);
}
