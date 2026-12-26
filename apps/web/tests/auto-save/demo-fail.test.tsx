import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { area, messages, openEditor } from "../draft-editor/helpers";
import { demoCampaigns } from "../helpers/demoStore";
import { slow } from "./slow";

beforeEach(() => (localStorage.clear(), sessionStorage.clear()));
afterEach(() => (cleanup(), vi.restoreAllMocks()));
const typeIn = (label: string, value: string) => fireEvent.change(area(label), { target: { value } });

for (const locale of ["en", "ms"] as const) {
  const t = messages[locale].DraftEditor;

  test(`in ${locale}, a failed save shows a short error, the text stays, and the next change saves it`, async () => {
    openEditor(locale);
    const full = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(full);
    typeIn(t.parts.title, "Bobby walks");
    await screen.findByText(t.saveStatus.failed, undefined, slow);
    expect(area(t.parts.title).value).toBe("Bobby walks");
    setItem.mockRestore();
    typeIn(t.parts.title, "Bobby walks again");
    await waitFor(() => expect(demoCampaigns()[0].parts?.title).toBe("Bobby walks again"), slow);
  });
}
