import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { demoCampaigns } from "../helpers/demoStore";
import { fillToReview } from "./flow";
import { button, field, messages, renderIn, type } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);

for (const locale of ["en", "ms"] as const) {
  const { NewCampaign: t, DraftEditor: editor } = messages[locale];
  const preview = () => screen.getByRole("article").textContent;

  // B-180, criterion 1.
  test(`in ${locale}, each part shows in the preview while the shelter types, with no save and no new page`, async () => {
    renderIn(locale, <NewCampaignForm />);
    await fillToReview(t);
    for (const part of ["title", "story", "need"] as const) {
      for (const text of [`New ${part}`, `New ${part} for Bobby`]) {
        type(editor.parts[part], text);
        expect(preview()).toContain(text);
      }
    }
    expect(demoCampaigns()).toEqual([]);
    expect(mocks.push).not.toHaveBeenCalled();
  });

  test(`in ${locale}, Back keeps the edited part, and the other parts follow the corrected facts`, async () => {
    renderIn(locale, <NewCampaignForm />);
    await fillToReview(t);
    type(editor.parts.story, "Bobby likes walks.");
    fireEvent.click(button(t.back));
    type(t.careNeedLabel, "A new cast");
    fireEvent.click(button(t.continue));
    expect(field(editor.parts.story).value).toBe("Bobby likes walks.");
    expect(field(editor.parts.title).value).toContain("A new cast");
    expect(preview()).toContain("Bobby likes walks.");
    expect(preview()).not.toContain("Surgery on a broken leg");
  });
}
