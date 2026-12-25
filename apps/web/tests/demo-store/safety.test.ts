import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { addDemoUpdate, decideDemo } from "../../lib/demo/demoActions";
import { addDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { readDemo, resetDemo } from "../../lib/demo/demoStore";
import { bobby } from "../draft-editor/helpers";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" };
const update = { campaignId: "milo-vaccines", date: "2026-12-17", text: "Milo is well." };

test("a storage that is full or blocked throws and keeps the data as it was", () => {
  const saved = addDemoCampaign(bobby);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  expect(() => sendDemoCampaign(saved.id, parts)).toThrow();
  expect(readDemo().campaigns).toEqual([saved]);
});

test("the demo store never calls the API or the network", () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  const campaign = addDemoCampaign(bobby);
  sendDemoCampaign(campaign.id, parts);
  decideDemo("campaigns", campaign.id, { status: "published" });
  decideDemo("updates", addDemoUpdate(update).id, { status: "rejected", reason: "No" });
  resetDemo();
  expect(fetch).not.toHaveBeenCalled();
});
