// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { recordSponsorship } from "../../lib/recordSponsorship";
import { stubFetch } from "../campaign-api/fetchStub";
import { body, choice, key } from "./setup";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

test.each([
  ["no body", null],
  ["a list", [body]],
  ["simulated is not true", { ...body, simulated: "true" }],
  ["no simulated", { ...body, simulated: undefined }],
  ["a reference that is not a uuid", { ...body, reference: "SIM-AAAA-BBBB" }],
  ["other campaigns", { ...body, campaign_ids: ["milo-vaccines"] }],
  ["the campaigns in another sequence", { ...body, campaign_ids: ["lucky-rescue", "milo-vaccines"] }],
  ["another amount", { ...body, amount: 500 }],
  ["no date", { ...body, created_at: undefined }],
  ["a date that is not a date", { ...body, created_at: "yesterday" }],
])("201 with %s does not agree with the choice, so the result is unavailable", async (_, answer) => {
  stubFetch(201, answer);
  expect(await recordSponsorship(choice, key)).toEqual({
    error: "unavailable",
  });
});

test("a body that is not JSON gives unavailable", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("<html>", { status: 201 })),
  );
  expect(await recordSponsorship(choice, key)).toEqual({
    error: "unavailable",
  });
});
