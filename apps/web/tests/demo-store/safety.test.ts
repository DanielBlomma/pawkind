import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { addDemoUpdate, decideDemo } from "../../lib/demo/demoActions";
import { saveDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { readDemo, resetDemo } from "../../lib/demo/demoStore";
import { bobby } from "../draft-editor/helpers";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" };
const update = { campaignId: "milo-vaccines", date: "2026-12-17", text: "Milo is well." };

test("a storage that is full or blocked rejects and keeps the data as it was", async () => {
  const saved = await saveDemoCampaign(bobby, undefined, "en");
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  await expect(sendDemoCampaign(saved, parts, "en")).rejects.toThrow();
  expect(readDemo().campaigns).toEqual([saved]);
});

test("the demo store never calls the API or the network", async () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  const campaign = await saveDemoCampaign(bobby, undefined, "en");
  await sendDemoCampaign(campaign, parts, "en");
  await decideDemo("campaigns", campaign.id, { status: "published" });
  const sent = await addDemoUpdate(update, "en");
  await decideDemo("updates", sent.id, { status: "rejected", reason: "No", reasonLocale: "en" });
  await resetDemo();
  expect(fetch).not.toHaveBeenCalled();
});
