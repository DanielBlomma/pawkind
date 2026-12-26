import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), publish: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create, publishOwnRevision: mocks.publish }));

import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { area } from "../draft-editor/helpers";
import { click, messages, revised } from "./helpers";
import { openTabDraft, tabKey } from "./tabDraft";

const t = messages.en.DraftEditor;
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
});
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

test("without an answer of the API, the draft stays in the tab with the typed text; a retry moves it once", async () => {
  mocks.create.mockResolvedValueOnce({ error: "unavailable" }).mockResolvedValueOnce({ campaign: revised(2, "Edited") });
  mocks.publish.mockResolvedValue({ campaign: revised(2, "Edited") });
  vi.stubGlobal("fetch", async (url: string) => (url.startsWith("data:") ? new Response("x") : Response.json({ id: "p1" })));
  openTabDraft();
  fireEvent.change(area(t.parts.title), { target: { value: "Edited" } });
  click(t.send);
  await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(messages.en.OwnCampaign.unavailable));
  expect(area(t.parts.title).value).toBe("Edited");
  expect(JSON.parse(String(sessionStorage.getItem(tabKey)))).toHaveLength(1);
  click(t.send);
  await waitFor(() => expect(mocks.publish).toHaveBeenCalledWith(expect.any(String), revised(2, "").id, 2));
  expect(mocks.create).toHaveBeenCalledTimes(2);
  expect(sessionStorage.getItem(tabKey)).toBe("[]");
});
