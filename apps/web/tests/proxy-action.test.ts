import { NextRequest } from "next/server";
import { beforeEach, expect, test, vi } from "vitest";

import { campaignNotFoundHeader } from "../lib/not-found";
import proxy from "../proxy";
import { stubFetch } from "./campaign-api/fetchStub";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

const marker = async (method: string, headers: Record<string, string>) => {
  const url = new URL("/en/campaigns/rejected-campaign", "http://localhost");
  const response = await proxy(new NextRequest(url, { method, headers }));
  return response.headers.get(`x-middleware-request-${campaignNotFoundHeader}`);
};

/** B-26: a server action on the page of a campaign that is gone gets its own result, not the not-found page. */
test("a server action POST is not marked, also when the browser sends the header", async () => {
  stubFetch(404);
  expect(await marker("POST", { "next-action": "abc", [campaignNotFoundHeader]: "1" })).toBeNull();
});

test.each([
  ["GET", { "next-action": "abc" }],
  ["POST", {}],
])("a %s request without a server action still gets the not-found mark", async (method, headers) => {
  stubFetch(404);
  expect(await marker(method, headers)).toBe("1");
});
