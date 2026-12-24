import { vi } from "vitest";

vi.mock("../../lib/session", () => ({ sessionHeaders: async () => ({ Cookie: "pawkind_session=t" }) }));

import { afterEach, expect, test } from "vitest";

import { fetchShareKit } from "../../lib/shareKitActions";
import { readyKit } from "./mocks";

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

const ready = readyKit() as unknown as { state: "ready"; texts: Record<string, unknown>[] };
test.each([
  ["a campaign that is not published (409)", answer(409, { detail: "x" })],
  ["the rate limit (429)", answer(429, { detail: "x" })],
  ["an error", answer(500, { detail: "x" })],
  ["an unknown state", answer(200, { state: "done" })],
  ["5 texts", answer(200, { ...ready, texts: ready.texts.slice(1) })],
  ["the same network and language two times", answer(200, { ...ready, texts: [...ready.texts.slice(1), ready.texts[1]] })],
  ["an unknown network", answer(200, { ...ready, texts: [{ ...ready.texts[0], network: "x" }, ...ready.texts.slice(1)] })],
  ["a text that is not text", answer(200, { ...ready, texts: [{ ...ready.texts[0], text: 5 }, ...ready.texts.slice(1)] })],
  ["parts that are not the text", answer(200, { ...ready, texts: [{ ...ready.texts[0], text: "x" }, ...ready.texts.slice(1)] })],
  ["no language of the facts", answer(200, { ...ready, facts_locale: "sv" })],
])("%s gives null", async (_, response) => {
  fetchMock.mockResolvedValueOnce(response);
  expect(await fetchShareKit("paws-haven-kl", "milo x", false)).toBeNull();
});
