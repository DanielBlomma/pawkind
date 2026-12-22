// @vitest-environment node
import { vi } from "vitest";

const jar = vi.hoisted(() => ({ set: vi.fn(), delete: vi.fn(), get: vi.fn() }));
const forwarded = new Headers({ "x-forwarded-for": "198.51.100.1, 203.0.113.9" });
vi.mock("next/headers", () => ({ cookies: async () => jar, headers: async () => forwarded }));

import { afterEach, beforeEach, expect, test } from "vitest";

import { stubFetch } from "../campaign-api/fetchStub";
import { calls, proof } from "./calls";

beforeEach(() => {
  vi.stubEnv("API_URL", "http://api.test");
  vi.stubEnv("WEB_SERVER_PROOF", proof);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** B-33: the web server tells the API the address of the browser, with the shared value. */
test.each(Object.keys(calls) as (keyof typeof calls)[])("the %s sends the client address", async (name) => {
  const fetchMock = stubFetch(500);
  await calls[name]();
  const sent = new Headers(fetchMock.mock.calls[0][1]?.headers);
  // The value is compared first, so that a failed test does not show it.
  const same = sent.get("X-Web-Server-Proof") === proof;
  expect([sent.get("X-Client-Address"), same]).toEqual(["203.0.113.9", true]);
});
