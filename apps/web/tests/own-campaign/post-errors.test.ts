import { vi } from "vitest";

vi.mock("../../lib/session", () => ({ sessionHeaders: async () => ({ Cookie: "pawkind_session=t" }) }));

import { afterEach, expect, test } from "vitest";

import { saveOwnRevision } from "../../lib/ownCampaignActions";
import { bobbyDraft } from "./helpers";

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const parts = bobbyDraft.revision.parts;

test.each([
  [answer(500, { detail: "x" }), "unavailable"],
  [answer(201, { detail: "no campaign" }), "unavailable"],
  [answer(201, { ...bobbyDraft, facts: undefined }), "unavailable"],
  [answer(403, { detail: "Shelter rejected" }), "refused"],
  [answer(404, { detail: "Campaign not found" }), "refused"],
  [answer(409, { detail: "Only a draft can be edited" }), "refused"],
  [answer(422, { detail: [] }), "refused"],
])("an answer %# gives %s", async (response, error) => {
  fetchMock.mockResolvedValueOnce(response);
  expect(await saveOwnRevision("s", "c", parts)).toEqual({ error });
});

test("no answer gives unavailable", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
  expect(await saveOwnRevision("s", "c", parts)).toEqual({ error: "unavailable" });
});
