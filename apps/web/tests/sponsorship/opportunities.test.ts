import { expect, test } from "vitest";

import { campaigns } from "../../lib/campaigns";
import { parseCampaignIds, parseSponsorships, sponsorOpportunities } from "../../lib/sponsorship";

test("the opportunities are the public campaigns that still need money, and a fully funded campaign does not show", () => {
  const ids = sponsorOpportunities.map(({ campaign }) => campaign.id);
  expect(ids).toEqual(campaigns.filter((campaign) => campaign.raised < campaign.target).map((campaign) => campaign.id));
  expect(ids).not.toContain("coco-food");
  expect(ids.length).toBeGreaterThan(1);
});

test("parseCampaignIds keeps known opportunities in the fixture sequence, without repeats", () => {
  expect(parseCampaignIds("lucky-rescue,milo-vaccines,lucky-rescue,nope,coco-food,")).toEqual(["milo-vaccines", "lucky-rescue"]);
  expect(parseCampaignIds(undefined)).toEqual([]);
  expect(parseCampaignIds("toString")).toEqual([]);
});

test.each([null, "", "not json", "[]", "42"])("stored text %j gives no sponsorships", (stored) => {
  expect(parseSponsorships(stored)).toEqual({});
});
