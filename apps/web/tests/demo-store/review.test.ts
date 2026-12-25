import { beforeEach, expect, test } from "vitest";

import { decideDemo } from "../../lib/demo/demoActions";
import { saveDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { bobby } from "../draft-editor/helpers";
import { demoCampaigns } from "../helpers/demoStore";

beforeEach(() => localStorage.clear());

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" };
const rejected = { status: "rejected", reason: "The photo is not clear.", reasonLocale: "en" } as const;

test("a rejected campaign keeps the reason, its language and the text; a new send keeps the text language", async () => {
  const saved = await saveDemoCampaign(bobby, undefined, "en");
  await sendDemoCampaign(saved, parts, "ms");
  await decideDemo("campaigns", saved.id, rejected);
  expect(demoCampaigns()[0]).toEqual({ ...saved, parts, locale: "ms", ...rejected });
  await sendDemoCampaign(saved, { ...parts, story: "Bobby is a brave dog." }, "en");
  expect(demoCampaigns()[0]).toEqual({ ...saved, parts: { ...parts, story: "Bobby is a brave dog." }, status: "waiting", locale: "ms" });
});

test("only a campaign that waits for review can get a decision", async () => {
  const saved = await saveDemoCampaign(bobby, undefined, "en");
  await expect(decideDemo("campaigns", saved.id, { status: "published" })).rejects.toThrow();
  await sendDemoCampaign(saved, parts, "en");
  await decideDemo("campaigns", saved.id, { status: "published" });
  expect(demoCampaigns()[0].status).toBe("published");
  await expect(decideDemo("campaigns", saved.id, rejected)).rejects.toThrow();
});
