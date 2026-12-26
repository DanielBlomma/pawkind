import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { addDemoUpdate, decideDemo } from "../../lib/demo/demoActions";
import { saveDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { readDemo, resetDemo } from "../../lib/demo/demoStore";
import { bobby } from "../draft-editor/helpers";

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" };

test("each change holds the one Web Lock of the demo store from the read to the write, also the reset", async () => {
  const names: string[] = [];
  let queue = Promise.resolve();
  // One lock at a time, as the browser gives it to all tabs.
  const request = (name: string, change: () => Promise<unknown>) => {
    names.push(name);
    const run = queue.then(change);
    queue = run.then(() => undefined, () => undefined);
    return run;
  };
  vi.stubGlobal("navigator", { ...navigator, locks: { request } });
  const campaign = await saveDemoCampaign(bobby, undefined, "en");
  await sendDemoCampaign(campaign, parts, "en");
  await decideDemo("campaigns", campaign.id, { status: "published" });
  const updates = await Promise.all([addDemoUpdate({ campaignId: "milo-vaccines", date: "2026-12-17", text: "A" }, "en"), addDemoUpdate({ campaignId: "milo-vaccines", date: "2026-12-17", text: "B" }, "en")]);
  expect(readDemo().updates.map((item) => item.text).sort()).toEqual(["A", "B"]);
  expect(updates).toHaveLength(2);
  await resetDemo();
  expect(names).toEqual(Array(6).fill("pawkind-demo"));
});
