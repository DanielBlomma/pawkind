// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { readTimeoutMs } from "../../lib/apiGet";
import { stubFetch } from "../campaign-api/fetchStub";
import { noAnswer, timeoutSignal, watch } from "./clock";
import { mark } from "./proxyMark";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const paths = ["/en/campaigns/kiki-1a2b", "/ms/campaigns/kiki-1a2b/donate/review", "/en/shelter/paws-haven-kl"];

test.each(paths)("%s: the proxy marks a 503, a refused connection and no answer in the limit", async (path) => {
  stubFetch(503);
  expect(await mark(path)).toBe("1");
  vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
  expect(await mark(path)).toBe("1");

  vi.useFakeTimers();
  vi.spyOn(AbortSignal, "timeout").mockImplementation(timeoutSignal);
  vi.stubGlobal("fetch", vi.fn(noAnswer));
  const done = watch(mark(path));
  await vi.advanceTimersByTimeAsync(readTimeoutMs);
  expect(done).toEqual({ value: "1" });
});

test.each(paths)("%s: an answer of the API gives no mark, also when the browser sends it", async (path) => {
  for (const status of [200, 404]) {
    stubFetch(status, { id: "x" });
    expect(await mark(path)).toBeNull();
  }
});

test("a server action and Discover get no mark and do not ask the API", async () => {
  const fetchMock = stubFetch(503);
  expect(await mark(paths[0], { method: "POST", headers: { "next-action": "abc" } })).toBeNull();
  expect(await mark("/en")).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

// The donor and the member of a shelter keep the full limit of the account check there.
test.each(["/en/campaigns/kiki-1a2b/update", "/ms/campaigns/kiki-1a2b/update/"])("%s gets no mark for a 503", async (path) => {
  const fetchMock = stubFetch(503);
  expect(await mark(path)).toBeNull();
  expect(fetchMock).toHaveBeenCalledOnce();
});
