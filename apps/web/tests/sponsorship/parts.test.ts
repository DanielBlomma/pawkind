import { expect, test } from "vitest";

import { sponsorshipParts } from "../../lib/sponsorship";

// The observer of TS-3 in docs/usability/moderator-guide.md uses the case of RM 500 for three campaigns.
test.each([
  { amount: 500, expected: [500] },
  { amount: 500, expected: [250, 250] },
  { amount: 500, expected: [166.67, 166.67, 166.66] },
  { amount: 300, expected: [100, 100, 100] },
  { amount: 100, expected: [33.34, 33.33, 33.33] },
])("RM $amount gives the parts $expected, one for each campaign in sequence", ({ amount, expected }) => {
  const campaignIds = ["milo", "rimau", "kiki"].slice(0, expected.length);
  const parts = expected.map((part, index) => ({ campaignId: campaignIds[index], amount: part }));
  expect(sponsorshipParts({ campaignIds, amount })).toEqual(parts);
});
