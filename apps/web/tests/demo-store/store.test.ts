import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { addDemoUpdate } from "../../lib/demo/demoActions";
import { addDemoCampaign } from "../../lib/demo/demoCampaigns";
import { demoKey, readDemo, resetDemo, subscribeDemo } from "../../lib/demo/demoStore";
import { parseDemo } from "../../lib/demo/demoTypes";
import { bobby } from "../draft-editor/helpers";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const update = { campaignId: "milo-vaccines", date: "2026-12-17", text: "Milo is well." };

test("text that is not demo data gives empty lists, and a bad item or status is left out", () => {
  const empty = { campaigns: [], updates: [] };
  expect(parseDemo(null)).toEqual(empty);
  expect(parseDemo("{")).toEqual(empty);
  expect(parseDemo("[1]")).toEqual(empty);
  const good = { ...update, id: "u", status: "waiting" };
  const text = JSON.stringify({ campaigns: [{ id: "x" }], updates: [good, { ...good, status: "lost" }, { ...good, reason: 1 }] });
  expect(parseDemo(text)).toEqual({ campaigns: [], updates: [good] });
});

test("Reset demo removes all demo data and tells the listeners", () => {
  const listener = vi.fn();
  const stop = subscribeDemo(listener);
  addDemoCampaign(bobby);
  addDemoUpdate(update);
  expect(listener).toHaveBeenCalledTimes(2);
  resetDemo();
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
