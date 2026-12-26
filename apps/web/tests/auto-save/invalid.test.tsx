import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { area, messages, openEditor } from "../draft-editor/helpers";
import { demoCampaigns } from "../helpers/demoStore";
import { renderIn } from "../new-campaign/helpers";
import { slow } from "./slow";

beforeEach(() => (localStorage.clear(), sessionStorage.clear()));
afterEach(cleanup);

for (const locale of ["en", "ms"] as const) {
  const t = messages[locale].DraftEditor;
  const invalid = t.saveStatus.invalid.replace("{max, number}", "1,000");

  test(`in ${locale}, an empty part is not saved, the status says why, and a reload keeps the other parts`, async () => {
    const saved = openEditor(locale);
    fireEvent.change(area(t.parts.title), { target: { value: "Bobby walks" } });
    fireEvent.change(area(t.parts.story), { target: { value: "  " } });
    expect(screen.getByText(invalid).getAttribute("role")).toBe("status");
    cleanup();
    expect(demoCampaigns()).toEqual([saved]);
    renderIn(locale, <DraftEditorPage id={saved.id} />);
    expect([area(t.parts.title).value, area(t.parts.story).value]).toEqual(["Bobby walks", "  "]);
    fireEvent.change(area(t.parts.story), { target: { value: "Bobby runs." } });
    await screen.findByText(t.saveStatus.saved, undefined, slow);
    expect(demoCampaigns()[0].parts).toMatchObject({ title: "Bobby walks", story: "Bobby runs." });
  });
}
