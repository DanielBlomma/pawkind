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
afterEach(cleanup);

test.each(["unavailable", "refused"] as const)("a %s save shows the error and keeps the typed text", async (error) => {
  mocks.save.mockResolvedValueOnce({ error }).mockResolvedValueOnce({ campaign: revised(2, "Typed") });
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
  await ready();
  fireEvent.change(area(t.parts.title), { target: { value: "Typed" } });
  click(t.preview);
  await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(own[error]));
  expect(area(t.parts.title).value).toBe("Typed");
  expect(screen.queryByRole("article")).toBeNull();
  click(t.preview);
  await waitFor(() => expect(screen.getByRole("article")).toBeTruthy());
  expect(screen.queryByRole("alert")).toBeNull();
});
