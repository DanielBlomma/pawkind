import { beforeEach, expect, test, vi } from "vitest";

import { forward } from "../../lib/apiForward";
import { apiPath } from "../../lib/forwardChecks";
import { answer, stub } from "./forwardStub";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

test("a photo answer keeps the type and the cache rules, and no other header", async () => {
  const headers = { "content-type": "image/jpeg", "cache-control": "private, no-store", "x-content-type-options": "nosniff", "set-cookie": "a=b" };
  stub(answer(headers));
  const result = await forward(new Request("http://web.test/api/x"), "/shelters/a/page/photos/1");
  expect(Object.fromEntries(result.headers)).toEqual({ "cache-control": "private, no-store", "content-type": "image/jpeg", "x-content-type-options": "nosniff" });
  expect(await result.text()).toBe("photo");
});

test("no answer of the API gives 502, and a path with . or .. gives 404", async () => {
  stub(new Error("down"));
  expect((await forward(new Request("http://web.test/api/x"), "/shelter-pages/a")).status).toBe(502);
  expect(apiPath("shelters", "..", "page")).toBeNull();
  expect(apiPath("shelters", "a b", "page")).toBe("/shelters/a%20b/page");
  expect((await forward(new Request("http://web.test/api/x"), null)).status).toBe(404);
});
