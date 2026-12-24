// @vitest-environment node
import { vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "tok" }) }) }));

import { beforeEach, expect, test } from "vitest";

import { decide } from "../../lib/decide";
import { reply } from "./reply";


beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

test.each([
  [422, undefined, "invalid"],
  [409, { detail: "Not in the review queue" }, "notInQueue"],
  [409, { detail: "The campaign is not complete" }, "incomplete"],
  [409, { detail: "The translation is in progress" }, "translating"],
  [422, { detail: "Type of help required" }, "cause"],
  [409, { detail: "Other" }, "unavailable"],
  [404, undefined, "notFound"],
  [401, undefined, "denied"],
  [403, undefined, "denied"],
  [500, undefined, "unavailable"],
  [200, undefined, "unavailable"],
] as const)("the answer %i %o gives %s", async (status, body, result) => {
  reply(status, body);
  expect(await decide("campaign", "gebu", "reject", "x")).toBe(result);
});

test("no answer gives unavailable", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
  expect(await decide("shelter", "happy", "approve")).toBe("unavailable");
});
