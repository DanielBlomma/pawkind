import { beforeEach, expect, test } from "vitest";

import { findSponsorship, readStoredSponsorships, saveSponsorship } from "../../lib/sponsorship";
import { storedSponsorships } from "./helpers";

beforeEach(() => sessionStorage.clear());

test("saveSponsorship keeps the parts, and the same choice with the same reference keeps no second sponsorship", () => {
  const choice = { campaignIds: ["milo-vaccines", "bella-leg-surgery", "lucky-rescue"], amount: 100 };
  const first = saveSponsorship("SIM-AAAA-BBBB", choice, new Date(2026, 11, 17));
  expect(first).toEqual({
    reference: "SIM-AAAA-BBBB",
    amount: 100,
    date: "2026-12-17",
    parts: [
      { campaignId: "milo-vaccines", amount: 33.34 },
      { campaignId: "bella-leg-surgery", amount: 33.33 },
      { campaignId: "lucky-rescue", amount: 33.33 },
    ],
  });
  expect(saveSponsorship("SIM-AAAA-BBBB", choice)).toEqual(first);
  expect(() => saveSponsorship("SIM-AAAA-BBBB", { ...choice, amount: 200 })).toThrow();
  expect(() => saveSponsorship("SIM-AAAA-BBBB", { ...choice, campaignIds: ["milo-vaccines"] })).toThrow();
  expect(storedSponsorships()).toEqual([first]);
  expect(findSponsorship(readStoredSponsorships(), "SIM-AAAA-BBBB")).toEqual(first);
  expect(findSponsorship(readStoredSponsorships(), "toString")).toBeUndefined();
});
