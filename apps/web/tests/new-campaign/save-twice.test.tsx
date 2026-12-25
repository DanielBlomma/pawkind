import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { act, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { demoCampaigns } from "../helpers/demoStore";
import { fillToReview } from "./flow";
import { button, messages, renderIn } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);
const t = messages.en.NewCampaign;
const stored = () => demoCampaigns().length;

test("two fast clicks on Save make one Draft, and Save is disabled after the first", async () => {
  renderIn("en", <NewCampaignForm />);
  await fillToReview(t);
  // Two clicks before React renders again, as a double click or two fast Enter presses.
  act(() => {
    button(t.save).click();
    button(t.save).click();
  });
  await waitFor(() => expect(mocks.push).toHaveBeenCalled());
  expect(stored()).toBe(1);
  expect(mocks.push).toHaveBeenCalledTimes(1);
  expect(button(t.save).disabled).toBe(true);
});
