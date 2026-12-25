import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { area } from "../draft-editor/helpers";
import { bobbyDraft, click, messages, renderOwn, revised } from "./helpers";
import { ready } from "./ready";

const t = messages.en.DraftEditor;
const own = messages.en.OwnCampaign;
beforeEach(() => Object.values(mocks).forEach((mock) => mock.mockReset()));
afterEach(() => (cleanup(), sessionStorage.clear()));

test.each(["unavailable", "refused"] as const)("a %s save shows the error, keeps the typed text and sends nothing; a retry sends it", async (error) => {
  mocks.save.mockResolvedValueOnce({ error }).mockResolvedValueOnce({ campaign: revised(2, "Typed") });
  mocks.publish.mockResolvedValue({ campaign: { ...revised(2, "Typed"), status: "in_review" } });
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
  await ready();
  fireEvent.change(area(t.parts.title), { target: { value: "Typed" } });
  click(t.send);
  await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(own[error]));
  expect(area(t.parts.title).value).toBe("Typed");
  expect(mocks.publish).not.toHaveBeenCalled();
  click(t.send);
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/en/shelters"));
  expect(mocks.publish).toHaveBeenCalledWith(expect.any(String), bobbyDraft.id, 2);
  expect(screen.queryByRole("alert")).toBeNull();
});
