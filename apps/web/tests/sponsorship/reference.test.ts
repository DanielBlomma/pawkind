import { beforeEach, expect, test } from "vitest";

import { campaigns } from "../../lib/campaigns";
import { readStoredSponsorships, saveSponsorship, sponsorshipReference } from "../../lib/sponsorship";

beforeEach(() => sessionStorage.clear());

test("sponsorshipReference keeps a free or matching reference from the URL, and else starts a new one", () => {
  const choice = { campaignIds: ["milo-vaccines"], amount: 500 };
  saveSponsorship("SIM-AAAA-BBBB", choice);
  const stored = readStoredSponsorships();
  expect(sponsorshipReference(stored, "SIM-AAAA-BBBB", choice)).toBe("SIM-AAAA-BBBB");
  expect(sponsorshipReference(stored, "SIM-CCCC-DDDD", choice)).toBe("SIM-CCCC-DDDD");
  expect(sponsorshipReference(stored, "SIM-AAAA-BBBB", { ...choice, amount: 600 })).not.toBe("SIM-AAAA-BBBB");
  expect(sponsorshipReference(stored, null, choice)).toMatch(/^SIM-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
});

test("a sponsorship does not change the public progress of a campaign", () => {
  const before = campaigns.map((campaign) => campaign.raised);
  saveSponsorship("SIM-AAAA-BBBB", { campaignIds: ["milo-vaccines"], amount: 50000 });
  expect(campaigns.map((campaign) => campaign.raised)).toEqual(before);
});
