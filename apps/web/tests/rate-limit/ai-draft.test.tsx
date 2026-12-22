import { vi } from "vitest";

const { mocks } = await vi.hoisted(() => import("../ai-draft/mocks"));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start, fetchOwnDraft: mocks.fetch }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { waitForDraft } from "../../lib/waitForDraft";
import { area } from "../draft-editor/helpers";
import { bobbyDraft, messages, renderOwn } from "../own-campaign/helpers";

afterEach(() => (cleanup(), vi.useRealTimers()));

/** B-33 T3: an AI draft above the rate limit shows an alert; the template draft stays and the shelter can edit. */
test.each(["en", "ms"] as const)("in %s, a 429 of the AI draft shows the too-many alert", async (locale) => {
  mocks.start.mockReset().mockResolvedValue("tooMany");
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />, locale);
  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain(messages[locale].AiDraft.tooMany.title);
  expect(alert.textContent).toContain(messages[locale].AiDraft.tooMany.text);
  const title = area(messages[locale].DraftEditor.parts.title);
  expect([title.value, title.disabled]).toEqual([bobbyDraft.revision.parts.title, false]);
});

test("a 429 of a later read ends the wait with tooMany", async () => {
  vi.useFakeTimers();
  mocks.start.mockReset().mockResolvedValue({ state: "in_progress", parts: null });
  mocks.fetch.mockReset().mockResolvedValue("tooMany");
  const result = waitForDraft("s", "c", () => false);
  await vi.advanceTimersByTimeAsync(2000);
  expect(await result).toBe("tooMany");
  expect(mocks.fetch).toHaveBeenCalledTimes(1);
});
