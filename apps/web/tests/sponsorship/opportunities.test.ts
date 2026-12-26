import { expect, test } from "vitest";

import { campaigns } from "../../lib/campaigns";
import { parseCampaignIds, parseSponsorships, sponsorOpportunities } from "../../lib/sponsorship";

test("the opportunities are the public campaigns that still need money, and a fully funded campaign does not show", () => {
  const ids = sponsorOpportunities.map(({ campaign }) => campaign.id);
  expect(ids).toEqual(campaigns.filter((campaign) => campaign.raised < campaign.target).map((campaign) => campaign.id));
  expect(ids).not.toContain("coco-food");
  expect(ids.length).toBeGreaterThan(1);
});

test("parseCampaignIds gives the demo campaigns in the fixture sequence, then the other ids, without repeats", () => {
  expect(parseCampaignIds("luna-2,lucky-rescue,kiki-1,milo-vaccines,lucky-rescue,luna-2,")).toEqual([
    "milo-vaccines",
    "lucky-rescue",
    "luna-2",
    "kiki-1",
  ]);
  expect(parseCampaignIds(undefined)).toEqual([]);
  expect(parseCampaignIds("")).toEqual([]);
});

test.each([null, "", "not json", "[]", "42"])("stored text %j gives no sponsorships", (stored) => {
  expect(parseSponsorships(stored)).toEqual({});
});
