import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>(), create: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { fillToReview } from "../new-campaign/flow";
import { button } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { messages, renderOwn } from "../own-campaign/helpers";

resetMocks(mocks);
const t = messages.en.NewCampaign;

/** B-33 T3: a new campaign above the rate limit shows an alert, and the form keeps the facts. */
test("a 429 save of a new campaign shows the too-many alert and stays on step 3", async () => {
  mocks.create.mockReset().mockResolvedValue({ error: "tooMany" });
  renderOwn(<NewCampaignForm />);
  await fillToReview(t);
  fireEvent.click(button(t.save));
  await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(messages.en.OwnCampaign.tooMany));
  expect(button(t.save).disabled).toBe(false);
  expect(screen.getAllByText("Surgery on a broken leg").length).toBeGreaterThan(0);
  expect(mocks.push).not.toHaveBeenCalled();
});
