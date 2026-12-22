// @vitest-environment node
import { vi } from "vitest";

const forwarded = new Headers({ "x-forwarded-for": "198.51.100.1, 203.0.113.9" });
vi.mock("next/headers", () => ({ cookies: async () => ({ get: vi.fn() }), headers: async () => forwarded }));
vi.mock("../../lib/session", () => ({ sessionHeaders: async () => ({ Cookie: "pawkind_session=t" }) }));

import { afterEach, beforeEach, expect, test } from "vitest";

import { stubFetch } from "../campaign-api/fetchStub";
import { proof } from "./calls";
import { editorCalls, tooMany } from "./editorCalls";

const names = Object.keys(editorCalls) as (keyof typeof editorCalls)[];
beforeEach(() => {
  vi.stubEnv("API_URL", "http://api.test");
  vi.stubEnv("WEB_SERVER_PROOF", proof);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** B-33 T3: the editor actions tell the API the address of the browser, and keep the session cookie. */
test.each(names)("the %s sends the client address and the session", async (name) => {
  const fetchMock = stubFetch(500);
  await editorCalls[name]();
  const sent = new Headers(fetchMock.mock.calls[0][1]?.headers);
  // The value is compared first, so that a failed test does not show it.
  const same = sent.get("X-Web-Server-Proof") === proof;
  expect([sent.get("X-Client-Address"), same, sent.get("Cookie")]).toEqual(["203.0.113.9", true, "pawkind_session=t"]);
});

test.each(names)("a 429 of the %s gives tooMany", async (name) => {
  stubFetch(429, { detail: "Too many requests" });
  expect(await editorCalls[name]()).toEqual(tooMany[name]);
});
