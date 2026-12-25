// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { GET } from "../../app/api/campaigns/[campaign]/route";
import { stubFetch } from "../campaign-api/fetchStub";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

const read = (campaign: string) => GET(new Request("http://web.test"), { params: Promise.resolve({ campaign }) });

test("the route gives the public campaign and no cache keeps it", async () => {
  const animal = { name: "Zed", species: "dog", image: "/campaigns/zed/photos/p1" };
  const fetchMock = stubFetch(200, { id: "zed", raised: 5, animal, shelter: { id: "s1" } });
  const response = await read("zed");
  expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/campaigns/zed");
  expect(response.headers.get("cache-control")).toBe("no-store");
  const shown = { ...animal, image: "/api/campaigns/zed/photos/p1" };
  expect(await response.json()).toEqual({ campaign: { id: "zed", raised: 5 }, animal: shown, shelter: { id: "s1" } });
});

test("a campaign that is not published gives 404, and an API that fails gives 502", async () => {
  stubFetch(404);
  expect((await read("draft-id")).status).toBe(404);
  stubFetch(503);
  expect((await read("zed")).status).toBe(502);
});

test("an id that changes the path gives 404 without a request", async () => {
  const fetchMock = stubFetch(200);
  expect((await read("..")).status).toBe(404);
  expect(fetchMock).not.toHaveBeenCalled();
});
