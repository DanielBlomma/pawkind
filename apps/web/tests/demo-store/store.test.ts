import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { addDemoUpdate } from "../../lib/demo/demoActions";
import { saveDemoCampaign } from "../../lib/demo/demoCampaigns";
import { demoKey, readDemo, resetDemo } from "../../lib/demo/demoStore";
import { subscribeDemo } from "../../lib/demo/demoSubscribe";
import { bobby } from "../draft-editor/helpers";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const update = { campaignId: "milo-vaccines", date: "2026-12-17", text: "Milo is well." };

test("Reset demo removes all demo data and tells the listeners", async () => {
  const listener = vi.fn();
  const stop = subscribeDemo(listener);
  await saveDemoCampaign(bobby, undefined, "en");
  await addDemoUpdate(update, "en");
  expect(listener).toHaveBeenCalledTimes(2);
  await resetDemo();
  expect(localStorage.getItem(demoKey)).toBeNull();
  expect(readDemo()).toEqual({ campaigns: [], updates: [] });
  expect(listener).toHaveBeenCalledTimes(3);
  stop();
});

test("a change of the demo in another tab tells the listeners; other keys do not", () => {
  const listener = vi.fn();
  const stop = subscribeDemo(listener);
  window.dispatchEvent(new StorageEvent("storage", { key: "pawkind-follows" }));
  window.dispatchEvent(new StorageEvent("storage", { key: demoKey }));
  expect(listener).toHaveBeenCalledTimes(1);
  stop();
});
