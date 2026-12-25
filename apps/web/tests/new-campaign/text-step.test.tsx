import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { demoCampaigns } from "../helpers/demoStore";
import { fillToReview } from "./flow";
import { button, heading, messages, photoUrl, renderIn, stepText } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);
const facts = { animalName: "Bobby", species: "dog", age: "", target: 1500, evidenceName: "estimate.pdf", photoSha256: "hash" };

for (const locale of ["en", "ms"] as const) {
  const { NewCampaign: t } = messages[locale];

  test(`in ${locale}, step 3 shows the photo and the template text, and Save keeps one Draft with no text`, async () => {
    renderIn(locale, <NewCampaignForm />);
    await fillToReview(t);
    expect(heading()).toContain(stepText(t, 3));
    const preview = within(screen.getByRole("article"));
    expect(preview.getByRole("img", { name: t.photoAlt.replace("{animal}", "Bobby") }).getAttribute("src")).toBe(photoUrl);
    fireEvent.click(button(t.save));
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(`/${locale}/shelters/demo`));
    expect(demoCampaigns()).toMatchObject([{ ...facts, status: "draft" }]);
    expect(demoCampaigns()[0].parts).toBeUndefined();
    expect(JSON.stringify(demoCampaigns())).not.toContain("%PDF");
  });
}
