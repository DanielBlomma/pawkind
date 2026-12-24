import { vi } from "vitest";

vi.mock("../../lib/session", () => ({ sessionHeaders: async () => ({ Cookie: "pawkind_session=t" }) }));

import { afterEach, expect, test } from "vitest";

import { fetchShareKit } from "../../lib/shareKitActions";
import { readyKit } from "./mocks";

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const url = `${process.env.API_URL}/shelters/paws-haven-kl/campaigns/milo%20x/share-kit`;

test("a read is a GET with the session cookie; Try again adds retry=true", async () => {
  fetchMock.mockResolvedValueOnce(answer(200, { state: "in_progress" })).mockResolvedValueOnce(answer(200, readyKit("ms")));
  expect(await fetchShareKit("paws-haven-kl", "milo x", false)).toEqual({ state: "in_progress" });
  expect(await fetchShareKit("paws-haven-kl", "milo x", true)).toEqual(readyKit("ms"));
  const [[first, init], [second]] = fetchMock.mock.calls;
  expect([first, init?.method, second]).toEqual([url, undefined, `${url}?retry=true`]);
  expect(new Headers(init?.headers).get("Cookie")).toBe("pawkind_session=t");
});

test("no answer gives null", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
  expect(await fetchShareKit("paws-haven-kl", "milo x", false)).toBeNull();
});
