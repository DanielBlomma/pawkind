import { beforeEach, expect, test } from "vitest";

import { decideDemo } from "../../lib/demo/demoActions";
import { addDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { bobby } from "../draft-editor/helpers";
import { demoCampaigns } from "../helpers/demoStore";

beforeEach(() => localStorage.clear());

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" };

test("a rejected campaign keeps the reason and its text; a new send removes the reason", () => {
  const saved = addDemoCampaign(bobby);
  sendDemoCampaign(saved.id, parts);
  decideDemo("campaigns", saved.id, { status: "rejected", reason: "The photo is not clear." });
  expect(demoCampaigns()[0]).toEqual({ ...saved, parts, status: "rejected", reason: "The photo is not clear." });
  sendDemoCampaign(saved.id, { ...parts, story: "Bobby is a brave dog." });
  expect(demoCampaigns()[0]).toEqual({ ...saved, parts: { ...parts, story: "Bobby is a brave dog." }, status: "waiting" });
});

test("only a campaign that waits for review can get a decision", () => {
  const saved = addDemoCampaign(bobby);
  expect(() => decideDemo("campaigns", saved.id, { status: "published" })).toThrow();
  sendDemoCampaign(saved.id, parts);
  decideDemo("campaigns", saved.id, { status: "published" });
  expect(demoCampaigns()[0].status).toBe("published");
  expect(() => decideDemo("campaigns", saved.id, { status: "rejected", reason: "No" })).toThrow();
});
