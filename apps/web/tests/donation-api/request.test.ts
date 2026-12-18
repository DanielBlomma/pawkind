// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { recordDonation } from "../../lib/recordDonation";
import { stubFetch } from "../campaign-api/fetchStub";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

const key = "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b";
const body = {
  reference: "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80",
  campaign_id: "milo-vaccines",
  amount: 35.5,
  created_at: "2026-12-18T08:00:00.123456Z",
  simulated: true,
};

test("POST /donations sends the donation and the key, and 201 gives the receipt", async () => {
  const fetchMock = stubFetch(201, body);
  const result = recordDonation("milo-vaccines", 35.5, key);
  const [url, init] = fetchMock.mock.calls[0];
  expect([url, init?.method]).toEqual(["http://api.test/donations", "POST"]);
  expect(new Headers(init?.headers).get("Idempotency-Key")).toBe(key);
  expect(JSON.parse(String(init?.body))).toEqual({ campaign_id: "milo-vaccines", amount: 35.5 });
  expect(await result).toEqual({
    receipt: { reference: body.reference, campaignId: "milo-vaccines", amount: 35.5, createdAt: body.created_at },
  });
});

test.each([400, 404, 409, 422])("%i gives rejected", async (status) => {
  stubFetch(status, { detail: "No" });
  expect(await recordDonation("milo-vaccines", 35.5, key)).toEqual({ error: "rejected" });
});

test.each([200, 500, 502, 503])("%i gives unavailable", async (status) => {
  stubFetch(status, body);
  expect(await recordDonation("milo-vaccines", 35.5, key)).toEqual({ error: "unavailable" });
});

test("no answer gives unavailable", async () => {
  for (const error of [new TypeError("fetch failed"), new DOMException("Timeout", "TimeoutError")]) {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(error)));
    expect(await recordDonation("milo-vaccines", 35.5, key)).toEqual({ error: "unavailable" });
  }
});
