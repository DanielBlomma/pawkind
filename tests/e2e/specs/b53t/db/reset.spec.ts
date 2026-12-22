import { expect } from "@playwright/test";

import { cardAmountText } from "../../campaignText";
import { test } from "../../consoleErrors";
import { confirm } from "../../b61t/db/page";
import { guideStep, runStep } from "../../b61t/db/step";
import { donate, raised } from "./discover";
import { tables } from "./tables";

// B-53 K2 and K3: after the one command of section 5 of the moderator guide, each campaign on Discover has the seed
// raised amount again. The step keeps the seed demo donations and all other demo data.
const none = "Deleted 0 simulated donations and 0 simulated sponsorships.\n";
const milo = "Vaccines for Milo";
const bella = "Leg surgery for Bella";

test("B-53 K2: one guide command resets the raised amount of each campaign to the seed", async ({ page }) => {
  expect(guideStep()).toBe("pnpm demo:reset\n");
  runStep();
  expect(runStep()).toBe(none);
  const seed = tables();
  const seedRaised = await raised(page, "k2-before");
  expect(seedRaised[milo]).toBe(cardAmountText("en", 120, 500));
  expect(seedRaised[bella]).toBe(cardAmountText("en", 1850, 3000));

  await donate(page, "milo-vaccines", "Milo", "RM 20");
  await donate(page, "bella-leg-surgery", "Bella", "RM 50");
  const donated = { ...seedRaised, [milo]: cardAmountText("en", 140, 500), [bella]: cardAmountText("en", 1900, 3000) };
  expect(await raised(page)).toEqual(donated);
  await confirm(page, "/en/sponsors", "?campaigns=milo-vaccines&amount=100", /\/sponsors\/confirmation\?ref=/);
  expect(await raised(page, "k2-donated")).toEqual(donated);
  const session = tables();
  expect(session.donation_simulations[0]).toBe(seed.donation_simulations[0] + 2);
  expect(session.sponsor_preferences[0]).toBe(seed.sponsor_preferences[0] + 1);

  expect(runStep()).toBe("Deleted 2 simulated donations and 1 simulated sponsorships.\n");
  expect(tables()).toEqual(seed);
  expect(await raised(page, "k2")).toEqual(seedRaised);
  expect(runStep()).toBe(none);
  expect(tables()).toEqual(seed);
});
