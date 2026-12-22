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
  method: "duitnow_qr",
  created_at: "2026-12-18T08:00:00.123456Z",
  simulated: true,
};

test.each(["duitnow_qr", "card"] as const)("POST /donations sends the donation, %s and the key", async (method) => {
  const fetchMock = stubFetch(201, { ...body, method });
  const result = await recordDonation("milo-vaccines", 35.5, method, key);
  const [url, init] = fetchMock.mock.calls[0];
  expect([url, init?.method]).toEqual(["http://api.test/donations", "POST"]);
  expect(new Headers(init?.headers).get("Idempotency-Key")).toBe(key);
  expect(JSON.parse(String(init?.body))).toEqual({ campaign_id: "milo-vaccines", amount: 35.5, method });
  expect(result).toEqual({
    receipt: { reference: body.reference, campaignId: "milo-vaccines", amount: 35.5, createdAt: body.created_at },
  });
});

const send = () => recordDonation("milo-vaccines", 35.5, "duitnow_qr", key);

test.each([400, 404, 409, 422])("%i gives rejected", async (status) => {
  stubFetch(status, { detail: "No" });
  expect(await send()).toEqual({ error: "rejected" });
});

test.each([200, 500, 502, 503])("%i gives unavailable", async (status) => {
  stubFetch(status, body);
  expect(await send()).toEqual({ error: "unavailable" });
});

test("no answer gives unavailable", async () => {
  for (const error of [new TypeError("fetch failed"), new DOMException("Timeout", "TimeoutError")]) {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(error)));
    expect(await send()).toEqual({ error: "unavailable" });
  }
});
