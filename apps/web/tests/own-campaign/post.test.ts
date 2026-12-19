import { vi } from "vitest";

vi.mock("../../lib/session", () => ({ sessionHeaders: async () => ({ Cookie: "pawkind_session=t" }) }));

import { afterEach, expect, test } from "vitest";

import { publishOwnRevision, saveOwnRevision } from "../../lib/ownCampaignActions";
import { bobbyDraft, revised } from "./helpers";

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const parts = bobbyDraft.revision.parts;

test("a save posts the parts with the session cookie and gives the new revision", async () => {
  fetchMock.mockResolvedValueOnce(answer(201, revised(2, "New")));
  expect(await saveOwnRevision("happy-tails-1a2b3c", "bobby-4d5e6f", parts)).toEqual({ campaign: revised(2, "New") });
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe(`${process.env.API_URL}/shelters/happy-tails-1a2b3c/campaigns/bobby-4d5e6f/revisions`);
  expect(init?.method).toBe("POST");
  expect(new Headers(init?.headers).get("Cookie")).toBe("pawkind_session=t");
  expect(JSON.parse(String(init?.body))).toEqual({ parts });
});

test("a publish of an old revision gives stale with the newest campaign of the API", async () => {
  fetchMock.mockResolvedValueOnce(answer(409, { detail: "Not the newest revision" }));
  fetchMock.mockResolvedValueOnce(answer(200, revised(3, "Newest")));
  expect(await publishOwnRevision("s", "c", 2)).toEqual({ error: "stale", campaign: revised(3, "Newest") });
  expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ revision: 2 });
  expect(fetchMock.mock.calls[1][0]).toBe(`${process.env.API_URL}/shelters/s/campaigns/c`);
});
