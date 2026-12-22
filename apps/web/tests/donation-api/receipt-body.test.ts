// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { recordDonation } from "../../lib/recordDonation";
import { stubFetch } from "../campaign-api/fetchStub";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

const good = {
  reference: "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80",
  campaign_id: "milo-vaccines",
  amount: 20,
  method: "card",
  created_at: "2026-12-18T08:00:00Z",
  simulated: true,
};

test.each([
  ["no body", null],
  ["a list", [good]],
  ["simulated is not true", { ...good, simulated: "true" }],
  ["no simulated", { ...good, simulated: undefined }],
  ["a reference that is not a uuid", { ...good, reference: "SIM-AAAA-BBBB" }],
  ["another campaign", { ...good, campaign_id: "bella-leg-surgery" }],
  ["another amount", { ...good, amount: 25 }],
  ["an amount as text", { ...good, amount: "20" }],
  ["another method", { ...good, method: "duitnow_qr" }],
  ["no method", { ...good, method: undefined }],
  ["no date", { ...good, created_at: undefined }],
  ["a date that is not a date", { ...good, created_at: "yesterday" }],
])("201 with %s is not a receipt, so the result is unavailable", async (_, body) => {
  stubFetch(201, body);
  expect(await recordDonation("milo-vaccines", 20, "card", "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b")).toEqual({ error: "unavailable" });
});

test("a JSON body that is not JSON gives unavailable", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 201 })));
  expect(await recordDonation("milo-vaccines", 20, "card", "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b")).toEqual({ error: "unavailable" });
});
