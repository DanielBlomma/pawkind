// @vitest-environment node
import { vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "tok" }) }) }));

import { beforeEach, expect, test } from "vitest";

import { decide } from "../../lib/decide";
import { reply } from "./reply";


beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

test("a rejection posts the reason with the session cookie", async () => {
  const fetchMock = reply(204);
  expect(await decide("campaign", "gebu dental", "reject", "No vet")).toBe("ok");
  const [url, init] = fetchMock.mock.calls[0];
  expect([url, init?.method]).toEqual(["http://api.test/moderation/campaigns/gebu%20dental/reject", "POST"]);
  expect(init?.headers).toMatchObject({ Cookie: "pawkind_session=tok" });
  expect(JSON.parse(String(init?.body))).toEqual({ reason: "No vet" });
});

test("an approval posts no body", async () => {
  const fetchMock = reply(204);
  expect(await decide("shelter", "happy", "approve")).toBe("ok");
  expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/moderation/shelters/happy/approve");
  expect(fetchMock.mock.calls[0][1]?.body).toBeUndefined();
});
