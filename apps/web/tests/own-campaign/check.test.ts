import { vi } from "vitest";

vi.mock("../../lib/session", () => ({ sessionHeaders: async () => ({ Cookie: "pawkind_session=t" }) }));

import { afterEach, expect, test } from "vitest";

import { fetchOwnCampaign, fetchOwnCampaigns } from "../../lib/ownCampaignApi";
import { isOwnCampaign } from "../../lib/ownCampaignCheck";
import { bobbyDraft } from "./helpers";

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

const { facts, revision } = bobbyDraft;
const bad = [
  { ...bobbyDraft, facts: undefined },
  { ...bobbyDraft, status: "gone" },
  { ...bobbyDraft, locale: "sv" },
  { ...bobbyDraft, facts: { ...facts, species: "bird" } },
  { ...bobbyDraft, facts: { ...facts, species: "rabbit" } },
  { ...bobbyDraft, facts: { ...facts, evidence: null } },
  { ...bobbyDraft, revision: { ...revision, number: "2" } },
  { ...bobbyDraft, revision: { ...revision, parts: { title: "T", story: "S" } } },
];

test("only a complete campaign of the API passes the check", () => {
  expect(isOwnCampaign(bobbyDraft)).toBe(true);
  // A campaign from before B-77 can keep the species "other" (#2742).
  expect(isOwnCampaign({ ...bobbyDraft, facts: { ...facts, species: "other" } })).toBe(true);
  for (const value of [null, "x", ...bad]) expect(isOwnCampaign(value)).toBe(false);
});

test("bad data of a GET gives null, so the page shows the load error and not the editor", async () => {
  for (const value of bad) {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(value)));
    expect(await fetchOwnCampaign("s", "c")).toBeNull();
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify([bobbyDraft, value])));
    expect(await fetchOwnCampaigns("s")).toBeNull();
  }
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify([bobbyDraft])));
  expect(await fetchOwnCampaigns("s")).toEqual([bobbyDraft]);
});
