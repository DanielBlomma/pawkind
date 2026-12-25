import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import * as store from "../../lib/demo/demoCampaigns";
import { area, messages } from "../draft-editor/helpers";
import { bobby } from "../draft-editor/helpers";
import { seedDemoCampaign } from "../helpers/demoStore";
import { renderIn } from "../new-campaign/helpers";
import { slow } from "./slow";

const t = messages.en.DraftEditor;
const parts = { title: "Bobby", story: "Bobby is a dog.", need: "Surgery" };
beforeEach(() => (localStorage.clear(), sessionStorage.clear()));
afterEach(() => (cleanup(), vi.restoreAllMocks()));

test("the text of before, typed again during a slow save, is Saving and stays after a reload", async () => {
  const save = vi.spyOn(store, "saveDemoCampaign").mockReturnValue(new Promise(() => {}));
  const saved = seedDemoCampaign(bobby, { parts, locale: "en" });
  renderIn("en", <DraftEditorPage id={saved.id} />);
  fireEvent.change(area(t.parts.title), { target: { value: "Other" } });
  await waitFor(() => expect(save).toHaveBeenCalled(), slow);
  fireEvent.change(area(t.parts.title), { target: { value: "Bobby" } });
  expect(document.querySelector(".draft-save-status:not(:empty)")?.textContent).toBe(t.saveStatus.saving);
  cleanup();
  // The slow save ends after the reload.
  localStorage.clear();
  const late = seedDemoCampaign(bobby, { id: saved.id, parts: { ...parts, title: "Other" }, locale: "en" });
  renderIn("en", <DraftEditorPage id={late.id} />);
  expect(area(t.parts.title).value).toBe("Bobby");
});
