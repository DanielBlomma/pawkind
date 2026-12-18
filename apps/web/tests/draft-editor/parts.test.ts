import { beforeEach, expect, test } from "vitest";

import { checkParts, draftTextMax } from "../../lib/draftParts";
import { newCampaignsKey as key, parseNewCampaigns, saveNewCampaign } from "../../lib/newCampaignStore";
import { photoTips } from "../../lib/photoTips";
import { publishNewCampaign } from "../../lib/publishCampaign";
import { bobby } from "./helpers";

beforeEach(() => sessionStorage.clear());

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" };
const stored = () => parseNewCampaigns(sessionStorage.getItem(key));

test("a part must have text and a maximum of 1,000 characters", () => {
  expect(draftTextMax).toBe(1000);
  expect(checkParts(parts)).toEqual({});
  expect(checkParts({ ...parts, story: "x".repeat(1000) })).toEqual({});
  expect(checkParts({ title: " ", story: "x".repeat(1001), need: "" })).toEqual({ title: "required", story: "tooLong", need: "required" });
});

test("the photo advice has a maximum of three tips", () => {
  expect(photoTips.length).toBeGreaterThan(0);
  expect(photoTips.length).toBeLessThanOrEqual(3);
});

test("publish keeps the trimmed text and the status Published of one campaign only", () => {
  const other = saveNewCampaign(bobby, key);
  const saved = saveNewCampaign(bobby, key);
  publishNewCampaign(saved.id, { ...parts, title: "  Help Bobby  " }, key);
  const [first, second] = stored();
  expect(first).toEqual({ ...saved, parts, status: "published" });
  expect(second).toEqual(other);
});

test("publish refuses a part that is not valid and an unknown campaign, and keeps nothing", () => {
  const saved = saveNewCampaign(bobby, key);
  expect(() => publishNewCampaign(saved.id, { ...parts, need: "" }, key)).toThrow();
  expect(() => publishNewCampaign(saved.id, { ...parts, story: "x".repeat(1001) }, key)).toThrow();
  expect(() => publishNewCampaign("unknown", parts, key)).toThrow();
  expect(stored()).toEqual([saved]);
});
