// @vitest-environment node
import { vi } from "vitest";

const incoming = vi.hoisted(() => ({ headers: new Headers() as Headers | null }));
vi.mock("next/headers", () => ({
  headers: async () => {
    if (!incoming.headers) throw new Error("outside a request");
    return incoming.headers;
  },
}));

import { afterEach, expect, test } from "vitest";

import { clientHeaders } from "../../lib/clientHeaders";

afterEach(() => vi.unstubAllEnvs());

/** Random in each run. The tests compare it first, so that a failed test does not show it. */
const proof = crypto.randomUUID();

test.each([
  ["one address", "203.0.113.9", "203.0.113.9"],
  ["a chain: Cloud Run adds the client last", "198.51.100.1, 203.0.113.9", "203.0.113.9"],
  ["IPv6", "2001:db8::1", "2001:db8::1"],
])("%s gives the last address with the value", async (_, forwarded, address) => {
  vi.stubEnv("WEB_SERVER_PROOF", proof);
  incoming.headers = new Headers({ "x-forwarded-for": forwarded });
  const sent = await clientHeaders();
  const same = sent["X-Web-Server-Proof"] === proof;
  expect([Object.keys(sent), sent["X-Client-Address"], same]).toEqual([["X-Client-Address", "X-Web-Server-Proof"], address, true]);
});

test.each([
  ["no value", "", new Headers({ "x-forwarded-for": "203.0.113.9" })],
  ["no address", proof, new Headers()],
  ["no request", proof, null],
])("%s gives no headers", async (_, value, headers) => {
  vi.stubEnv("WEB_SERVER_PROOF", value);
  incoming.headers = headers;
  expect(Object.keys(await clientHeaders())).toEqual([]);
});
