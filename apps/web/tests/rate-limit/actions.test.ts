// @vitest-environment node
import { vi } from "vitest";

const jar = vi.hoisted(() => ({ set: vi.fn(), delete: vi.fn(), get: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => jar, headers: async () => new Headers() }));

import { afterEach, beforeEach, expect, test } from "vitest";

import { stubFetch } from "../campaign-api/fetchStub";
import { calls } from "./calls";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

/** B-33: 429 is the rate limit of the API. Each action gives its "too many" result, and no cookie is kept. */
test.each([
  ["login", { error: "tooMany" }],
  ["signup", { error: "tooMany" }],
  ["donation", { error: "tooMany" }],
  ["report", "tooMany"],
  ["sponsorship", { error: "tooMany" }],
] as const)("429 to the %s gives tooMany", async (name, result) => {
  stubFetch(429, { detail: "Too many requests" });
  expect(await calls[name]()).toEqual(result);
  expect(jar.set).not.toHaveBeenCalled();
});
