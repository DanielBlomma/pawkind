import { vi } from "vitest";

vi.mock("../../lib/session", () => ({ sessionHeaders: async () => ({ Cookie: "pawkind_session=t" }) }));

import { afterEach, expect, test } from "vitest";

import { publishOwnRevision } from "../../lib/ownCampaignActions";

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

const refusal = (missing: unknown) => Response.json({ detail: "Campaign incomplete", missing }, { status: 422 });

test("a refused send gives each missing part in the order of the API", async () => {
  fetchMock.mockResolvedValueOnce(refusal(["story", "place", "photo"]));
  expect(await publishOwnRevision("s", "c", 2)).toEqual({ error: "incomplete", missing: ["story", "place", "photo"] });
});

test("an unknown part or a bad list is not shown", async () => {
  fetchMock.mockResolvedValueOnce(refusal(["photo", "<b>x</b>"]));
  expect(await publishOwnRevision("s", "c", 2)).toEqual({ error: "incomplete", missing: ["photo"] });
  fetchMock.mockResolvedValueOnce(refusal("place"));
  expect(await publishOwnRevision("s", "c", 2)).toEqual({ error: "incomplete", missing: [] });
});

test("another 422 is still refused", async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ detail: [] }, { status: 422 }));
  expect(await publishOwnRevision("s", "c", 2)).toEqual({ error: "refused" });
});
