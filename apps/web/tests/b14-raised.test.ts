import { expect, test } from "vitest";

import { campaignFixtures } from "../lib/campaignFixtures";
import { campaigns, raisedAmount } from "../lib/campaigns";

// B-14 K3: the raised amount is the sum of the recorded demo donations. No fixture keeps a raised number.
test("the raised amount of each campaign is the sum of its demo donations and keeps the earlier values", () => {
  expect(Object.fromEntries(campaigns.map((campaign) => [campaign.id, campaign.raised]))).toEqual({
    "milo-vaccines": 120,
    "bella-leg-surgery": 1850,
    "coco-food": 400,
    "lucky-rescue": 300,
    "oyen-sterilisation": 75,
    "putih-food": 0,
    "rimau-eye-treatment": 990,
    "max-sterilisation": 210,
  });
  for (const fixture of campaignFixtures) expect(Object.hasOwn(fixture, "raised"), fixture.id).toBe(false);
});

test("raisedAmount adds the amounts of the donations", () => {
  expect(raisedAmount({ donations: [{ date: "2026-12-01", amount: 5 }, { date: "2026-12-02", amount: 20 }] })).toBe(25);
  expect(raisedAmount({ donations: [] })).toBe(0);
});

test("each demo donation has a past date, newest first, and a whole positive amount in MYR", () => {
  for (const campaign of campaigns) {
    const dates = campaign.donations.map((donation) => donation.date);
    expect(dates, campaign.id).toEqual([...dates].sort().reverse());
    expect(dates.every((date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= "2026-12-16"), campaign.id).toBe(true);
    expect(campaign.donations.every(({ amount }) => Number.isInteger(amount) && amount > 0), campaign.id).toBe(true);
  }
});
