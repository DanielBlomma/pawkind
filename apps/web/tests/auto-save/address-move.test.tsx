import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { area, messages } from "../draft-editor/helpers";
import { revised } from "../own-campaign/helpers";
import { openTabDraft } from "../own-campaign/tabDraft";
import { later } from "../shelter-page/later";
import { leave } from "./leave";

const t = messages.en.DraftEditor;
beforeEach(() => sessionStorage.clear());
afterEach(() => (cleanup(), vi.restoreAllMocks()));

test("a slow move of a tab draft to the API does not change the address of the next page", async () => {
  const slow = later({ campaign: revised(2, "Edited") });
  mocks.create.mockReturnValue(slow.promise);
  openTabDraft();
  fireEvent.change(area(t.parts.title), { target: { value: "Edited" } });
  await vi.waitFor(() => expect(mocks.create).toHaveBeenCalled(), { timeout: 4000 });
  await leave(slow.answer);
});
