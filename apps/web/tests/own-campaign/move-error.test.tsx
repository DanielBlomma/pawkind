import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { area } from "../draft-editor/helpers";
import { approved, click, messages, previewTitle, revised } from "./helpers";
import { openTabDraft } from "./tabDraft";

const t = messages.en.DraftEditor;
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
});
afterEach(cleanup);

test("without an answer of the API, the draft stays in the tab with the typed text; a retry moves it once", async () => {
  mocks.create.mockResolvedValueOnce({ error: "unavailable" }).mockResolvedValueOnce({ campaign: revised(2, "Edited") });
  openTabDraft();
  fireEvent.change(area(t.parts.title), { target: { value: "Edited" } });
  click(t.preview);
  await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(messages.en.OwnCampaign.unavailable));
  expect(area(t.parts.title).value).toBe("Edited");
  expect(JSON.parse(String(sessionStorage.getItem(approved.draftsKey)))).toHaveLength(1);
  click(t.preview);
  await waitFor(() => expect(previewTitle()).toBe("Edited"));
  expect(mocks.create).toHaveBeenCalledTimes(2);
  expect(sessionStorage.getItem(approved.draftsKey)).toBe("[]");
});
