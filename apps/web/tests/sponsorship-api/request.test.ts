// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { recordSponsorship } from "../../lib/recordSponsorship";
import { stubFetch } from "../campaign-api/fetchStub";
import { body, choice, key } from "./setup";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

test("POST /sponsorships sends the choice and the key, and 201 gives the record", async () => {
  const fetchMock = stubFetch(201, body);
  const result = recordSponsorship(choice, key);
  const [url, init] = fetchMock.mock.calls[0];
  expect([url, init?.method]).toEqual(["http://api.test/sponsorships", "POST"]);
  expect(new Headers(init?.headers).get("Idempotency-Key")).toBe(key);
  expect(JSON.parse(String(init?.body))).toEqual({
    campaign_ids: ["milo-vaccines", "lucky-rescue"],
    amount: 500.5,
  });
  expect(await result).toEqual({
    sponsorship: { reference: body.reference, createdAt: body.created_at },
  });
});

test.each([400, 404, 409, 422])("%i gives rejected", async (status) => {
  stubFetch(status, { detail: "No" });
  expect(await recordSponsorship(choice, key)).toEqual({ error: "rejected" });
});

test.each([200, 500, 502, 503])("%i gives unavailable", async (status) => {
  stubFetch(status, body);
  expect(await recordSponsorship(choice, key)).toEqual({
    error: "unavailable",
  });
});

test("no answer gives unavailable", async () => {
  for (const error of [new TypeError("fetch failed"), new DOMException("Timeout", "TimeoutError")]) {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(error)),
    );
    expect(await recordSponsorship(choice, key)).toEqual({
      error: "unavailable",
    });
  }
});
