import { beforeEach, expect, test } from "vitest";

import { campaignViews } from "../lib/campaigns";
import { sponsoredCampaigns } from "../lib/sponsorDashboard";
import { saveSponsorship, sponsorshipsKey } from "../lib/sponsorship";

beforeEach(() => sessionStorage.clear());

test("sponsoredCampaigns sums the parts of all sponsorships in sen, in the sequence of the list", () => {
  // RM 500 over Milo and Lucky, and RM 100 over Milo, Oyen and Lucky (33.34, 33.33, 33.33).
  saveSponsorship("SIM-AAAA-AAAA", { campaignIds: ["milo-vaccines", "lucky-rescue"], amount: 500 });
  saveSponsorship("SIM-BBBB-BBBB", { campaignIds: ["milo-vaccines", "oyen-sterilisation", "lucky-rescue"], amount: 100 });
  expect(sponsoredCampaigns(sessionStorage.getItem(sponsorshipsKey), campaignViews).map(({ view, amount }) => [view.campaign.id, amount])).toEqual([
    ["milo-vaccines", 283.34],
    ["lucky-rescue", 283.33],
    ["oyen-sterilisation", 33.33],
  ]);
});

test.each([null, "", "not json", "[]", '{"SIM-X":{"parts":[{"campaignId":"no-such-campaign","amount":5}]}}', '{"SIM-X":{}}'])(
  "stored text %j gives no sponsored campaign",
  (value) => {
    expect(sponsoredCampaigns(value, campaignViews)).toEqual([]);
  },
);
