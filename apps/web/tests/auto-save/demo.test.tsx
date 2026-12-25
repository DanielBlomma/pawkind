import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { saveDemoCampaign } from "../../lib/demo/demoCampaigns";
import { area, messages, openEditor } from "../draft-editor/helpers";
import { demoCampaigns } from "../helpers/demoStore";
import { renderIn } from "../new-campaign/helpers";
import { slow } from "./slow";

beforeEach(() => (localStorage.clear(), sessionStorage.clear()));
afterEach(cleanup);
const typeIn = (label: string, value: string) => fireEvent.change(area(label), { target: { value } });

for (const locale of ["en", "ms"] as const) {
  const t = messages[locale].DraftEditor;
  const status = () => document.querySelector(".draft-save-status:not(:empty)")?.textContent;

  test(`in ${locale}, the status is empty, then Saving, then Saved, and a new open shows the text`, async () => {
    const { id } = openEditor(locale);
    expect(status()).toBeUndefined();
    typeIn(t.parts.story, "Bobby likes walks.");
    expect(status()).toBe(t.saveStatus.saving);
    await screen.findByText(t.saveStatus.saved, undefined, slow);
    expect(demoCampaigns()[0]).toMatchObject({ locale, parts: { story: "Bobby likes walks." } });
    typeIn(t.parts.story, "Bobby");
    expect(status()).toBe(t.saveStatus.saving);
    cleanup();
    renderIn(locale, <DraftEditorPage id={id} />);
    expect(area(t.parts.story).value).toBe("Bobby");
  });
}

test("a tab with no change never replaces the newer text of another tab", async () => {
  const newest = { title: "Help Bobby today", story: "Bobby is a dog.", need: "Surgery" };
  const saved = openEditor("ms");
  await act(() => saveDemoCampaign(saved, newest, "en"));
  await act(() => new Promise((done) => setTimeout(done, 1300)));
  cleanup();
  expect(demoCampaigns()).toMatchObject([{ parts: newest, locale: "en" }]);
});
