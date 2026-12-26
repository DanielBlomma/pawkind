import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { area } from "../draft-editor/helpers";
import { bobbyDraft, click, messages, renderOwn } from "../own-campaign/helpers";
import { ready } from "../own-campaign/ready";

afterEach(() => (cleanup(), sessionStorage.clear()));

/** B-33 T3: a save above the rate limit shows an alert, and the typed text stays in the editor. */
test.each(["en", "ms"] as const)("in %s, a 429 save shows the too-many alert and keeps the text", async (locale) => {
  const t = messages[locale].DraftEditor;
  mocks.save.mockReset().mockResolvedValue({ error: "tooMany" });
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />, locale);
  await ready(locale);
  fireEvent.change(area(t.parts.story), { target: { value: "Typed story" } });
  click(t.send);
  await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(messages[locale].OwnCampaign.tooMany));
  expect(area(t.parts.story).value).toBe("Typed story");
  expect(mocks.publish).not.toHaveBeenCalled();
});
