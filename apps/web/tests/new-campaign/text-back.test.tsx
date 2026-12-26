import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { fillToReview } from "./flow";
import { button, field, messages, renderIn, type } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);

for (const locale of ["en", "ms"] as const) {
  const { NewCampaign: t, DraftEditor: editor } = messages[locale];
  const preview = () => screen.getByRole("article").textContent;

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
