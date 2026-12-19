import { vi } from "vitest";

vi.mock("../../lib/session", () => ({ sessionHeaders: async () => ({ Cookie: "pawkind_session=t" }) }));

import { afterEach, expect, test } from "vitest";

import { fetchOwnDraft, startOwnDraft } from "../../lib/ownDraftActions";
import { aiParts } from "./mocks";

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const url = `${process.env.API_URL}/shelters/s/campaigns/c/draft`;

test("the start posts with the session cookie and no body, and the read uses GET", async () => {
  fetchMock.mockResolvedValueOnce(answer(200, { state: "in_progress", parts: null }));
  fetchMock.mockResolvedValueOnce(answer(200, { state: "ai_ready", parts: aiParts }));
  expect(await startOwnDraft("s", "c")).toEqual({ state: "in_progress", parts: null });
  expect(await fetchOwnDraft("s", "c")).toEqual({ state: "ai_ready", parts: aiParts });
  const [[startUrl, start], [readUrl, read]] = fetchMock.mock.calls;
  expect([startUrl, start?.method, start?.body, readUrl, read?.method]).toEqual([url, "POST", undefined, url, "GET"]);
  expect(new Headers(start?.headers).get("Cookie")).toBe("pawkind_session=t");
});

test.each([
  ["an error", answer(500, { detail: "x" })],
  ["a refusal", answer(403, { detail: "No access to this shelter" })],
  ["an unknown state", answer(200, { state: "done", parts: null })],
  ["ai_ready without parts", answer(200, { state: "ai_ready", parts: null })],
  ["a part that is not text", answer(200, { state: "ai_ready", parts: { ...aiParts, need: 5 } })],
])("%s gives null", async (_, response) => {
  fetchMock.mockResolvedValueOnce(response);
  expect(await fetchOwnDraft("s", "c")).toBeNull();
});

test("no answer gives null", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
  expect(await startOwnDraft("s", "c")).toBeNull();
});
