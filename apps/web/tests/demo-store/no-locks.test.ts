import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { addDemoUpdate } from "../../lib/demo/demoActions";
import { saveDemoCampaign } from "../../lib/demo/demoCampaigns";
import { readDemo, resetDemo } from "../../lib/demo/demoStore";
import { bobby } from "../draft-editor/helpers";
import { seedDemoCampaign } from "../helpers/demoStore";

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

// Without one lock of all tabs, two tabs can lose a change, so the store changes nothing.
test("without Web Locks, each change of the demo store rejects and keeps the data as it was", async () => {
  const kept = seedDemoCampaign(bobby);
  vi.stubGlobal("navigator", { ...navigator, locks: undefined });
  await expect(saveDemoCampaign(bobby, undefined, "en")).rejects.toThrow();
  await expect(addDemoUpdate({ campaignId: "milo-vaccines", date: "2026-12-17", text: "A" }, "en")).rejects.toThrow();
  await expect(resetDemo()).rejects.toThrow();
  expect(readDemo()).toEqual({ campaigns: [kept], updates: [] });
});
