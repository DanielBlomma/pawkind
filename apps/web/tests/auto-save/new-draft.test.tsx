import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { demoCampaigns } from "../helpers/demoStore";
import { fillToReview } from "../new-campaign/flow";
import { button, messages, renderIn, type } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { slow } from "./slow";

resetMocks(mocks);

for (const locale of ["en", "ms"] as const) {
  const { NewCampaign: t, DraftEditor: d } = messages[locale];

  test(`in ${locale}, step 3 saves one Draft with its address, and Back corrects the facts of the same Draft`, async () => {
    history.replaceState(null, "", `/${locale}/shelters/new`);
    renderIn(locale, <NewCampaignForm />);
    await fillToReview(t);
    await screen.findByText(d.saveStatus.saved);
    const [first] = demoCampaigns();
    expect(location.pathname).toBe(`/${locale}/shelters/drafts/${first.id}`);

    type(d.parts.story, "Bobby likes walks.");
    expect(screen.getByText(d.saveStatus.saving)).toBeTruthy();
    fireEvent.click(button(t.back));
    type(t.careNeedLabel, "A new cast");
    fireEvent.click(button(t.continue));
    await waitFor(() => expect(demoCampaigns()[0].careNeed).toBe("A new cast"), slow);
    const [saved, ...others] = demoCampaigns();
    expect(others).toEqual([]);
    expect(saved).toMatchObject({ id: first.id, status: "draft", locale, parts: { story: "Bobby likes walks." } });
    expect(saved.parts?.title).toContain("A new cast");
  });
}
