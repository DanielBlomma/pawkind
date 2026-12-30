// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { apiGet, readTimeoutMs } from "../../lib/apiGet";
import { sessionAccount } from "../../lib/session";
import { noAnswer, timeoutSignal, watch } from "./clock";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "a-session" }) }) }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("API_URL", "http://api.test");
  vi.spyOn(AbortSignal, "timeout").mockImplementation(timeoutSignal);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const reads = [
  ["apiGet", () => apiGet("/campaigns"), null],
  ["sessionAccount", () => sessionAccount(), "unavailable"],
] as const;

test("the limit is longer than the old 5 seconds and not more than 30 seconds", () => {
  expect(readTimeoutMs).toBeGreaterThan(5000);
  expect(readTimeoutMs).toBeLessThanOrEqual(30_000);
});

test.each(reads)("%s waits for an API that never answers until the limit, and then gives the error", async (_name, read, error) => {
  vi.stubGlobal("fetch", vi.fn(noAnswer));
  const done = watch(read());
  await vi.advanceTimersByTimeAsync(readTimeoutMs - 1);
  expect(done).toEqual({});
  await vi.advanceTimersByTimeAsync(1);
  expect(done).toEqual({ value: error });
});

test.each(reads)("%s gives the error at once for a refused connection and for a status 503", async (_name, read, error) => {
  for (const answer of [() => Promise.reject(new TypeError("fetch failed")), async () => new Response("", { status: 503 })]) {
    vi.stubGlobal("fetch", vi.fn(answer));
    const done = watch(read());
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toEqual({ value: error });
  }
});
