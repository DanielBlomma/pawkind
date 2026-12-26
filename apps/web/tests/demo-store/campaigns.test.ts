import { beforeEach, expect, test } from "vitest";

import { saveDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { bobby } from "../draft-editor/helpers";
import { demoCampaigns } from "../helpers/demoStore";

beforeEach(() => localStorage.clear());

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" };

test("a new demo campaign is a Draft, the first of the list, in localStorage", async () => {
  const first = await saveDemoCampaign(bobby, undefined, "en");
  const second = await saveDemoCampaign({ ...bobby, animalName: "Comel", species: "cat" }, undefined, "ms");
  expect(demoCampaigns()).toEqual([second, first]);
  expect(first).toEqual({ ...bobby, id: first.id, status: "draft", factsLocale: "en", createdAt: first.createdAt });
  expect(new Date(first.createdAt).toISOString()).toBe(first.createdAt);
  expect(second.factsLocale).toBe("ms");
  expect(sessionStorage.length).toBe(0);
});

test("the send keeps the trimmed text and the page language of one campaign only: Waiting for review", async () => {
  const other = await saveDemoCampaign(bobby, undefined, "en");
  const saved = await saveDemoCampaign(bobby, undefined, "en");
  await sendDemoCampaign(saved, { ...parts, title: "  Help Bobby  " }, "ms");
  expect(demoCampaigns()).toEqual([{ ...saved, parts, status: "waiting", locale: "ms" }, other]);
});

test("the send refuses a bad part, an unknown campaign and a sent campaign", async () => {
  const saved = await saveDemoCampaign(bobby, undefined, "en");
  await expect(sendDemoCampaign(saved, { ...parts, need: "" }, "en")).rejects.toThrow();
  await expect(sendDemoCampaign(saved, { ...parts, story: "x".repeat(1001) }, "en")).rejects.toThrow();
  await expect(sendDemoCampaign({ ...bobby, id: "unknown" }, parts, "en")).rejects.toThrow();
  expect(demoCampaigns()).toEqual([saved]);
  await sendDemoCampaign(saved, parts, "en");
  await expect(sendDemoCampaign(saved, parts, "en")).rejects.toThrow();
});
