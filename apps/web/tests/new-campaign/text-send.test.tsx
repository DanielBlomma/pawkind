import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { demoCampaigns } from "../helpers/demoStore";
import { fillToReview } from "./flow";
import { button, messages, renderIn, type } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);
const facts = { animalName: "Bobby", species: "dog", target: 1500, evidenceName: "estimate.pdf", photoSha256: "hash" };

for (const locale of ["en", "ms"] as const) {
  const { NewCampaign: t, DraftEditor: editor } = messages[locale];

  test(`in ${locale}, Send from step 3 keeps one campaign with the edited text, Waiting for review`, async () => {
    renderIn(locale, <NewCampaignForm />);
    await fillToReview(t);
    type(editor.parts.story, "Bobby likes walks.");
    fireEvent.click(button(editor.send));
    fireEvent.click(button(editor.send));
    await waitFor(() => expect(mocks.push.mock.calls).toEqual([[`/${locale}/shelters/demo`]]));
    expect(demoCampaigns()).toMatchObject([{ ...facts, status: "waiting", locale, parts: { story: "Bobby likes walks." } }]);
  });
}
