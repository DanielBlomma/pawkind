// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { apiDownHeader } from "../../lib/apiDown";
import { fetchCampaign } from "../../lib/campaignApi";
import { sessionAccount } from "../../lib/session";
import { fetchShelterPage } from "../../lib/shelterPage/read";
import { stubFetch } from "../campaign-api/fetchStub";
import { noAnswer, timeoutSignal, watch } from "./clock";

// The request has the mark of the proxy: the API gave no data for the 404 check.
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "a-session" }) }),
  headers: async () => new Headers({ [apiDownHeader]: "1" }),
}));

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("with the mark, the campaign and the shelter give the error and send no request", async () => {
  const fetchMock = stubFetch(200, { id: "x" });
  expect([await fetchCampaign("kiki-1a2b"), await fetchShelterPage("paws-haven-kl")]).toEqual([null, null]);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("with the mark, the session check still works, but it waits only 1 second", async () => {
  const account = { email: "s@x.org", role: "shelter_member", shelter_id: "paws-haven-kl" };
  stubFetch(200, account);
  expect(await sessionAccount()).toEqual(account);

  vi.useFakeTimers();
  vi.spyOn(AbortSignal, "timeout").mockImplementation(timeoutSignal);
  vi.stubGlobal("fetch", vi.fn(noAnswer));
  const done = watch(sessionAccount());
  await vi.advanceTimersByTimeAsync(999);
  expect(done).toEqual({});
  await vi.advanceTimersByTimeAsync(1);
  expect(done).toEqual({ value: "unavailable" });
});
