import { beforeEach, expect, test } from "vitest";

import { addDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { bobby } from "../draft-editor/helpers";
import { demoCampaigns } from "../helpers/demoStore";

beforeEach(() => localStorage.clear());

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" };

test("a new demo campaign is a Draft, the first of the list, in localStorage", () => {
  const first = addDemoCampaign(bobby);
  const second = addDemoCampaign({ ...bobby, animalName: "Comel", species: "cat" });
  expect(demoCampaigns()).toEqual([second, first]);
  expect(first).toEqual({ ...bobby, id: first.id, status: "draft" });
  expect(sessionStorage.length).toBe(0);
});

test("the send keeps the trimmed text of one campaign only, with the status Waiting for review", () => {
  const other = addDemoCampaign(bobby);
  const saved = addDemoCampaign(bobby);
  sendDemoCampaign(saved.id, { ...parts, title: "  Help Bobby  " });
  expect(demoCampaigns()).toEqual([{ ...saved, parts, status: "waiting" }, other]);
});

test("the send refuses a part that is not valid, an unknown campaign and a sent campaign, and keeps nothing", () => {
  const saved = addDemoCampaign(bobby);
  expect(() => sendDemoCampaign(saved.id, { ...parts, need: "" })).toThrow();
  expect(() => sendDemoCampaign(saved.id, { ...parts, story: "x".repeat(1001) })).toThrow();
  expect(() => sendDemoCampaign("unknown", parts)).toThrow();
  expect(demoCampaigns()).toEqual([saved]);
  sendDemoCampaign(saved.id, parts);
  expect(() => sendDemoCampaign(saved.id, parts)).toThrow();
});
