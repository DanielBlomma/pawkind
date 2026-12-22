import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { act } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { newCampaignsKey, parseNewCampaigns } from "../../lib/newCampaignStore";
import { fillToReview } from "./flow";
import { button, messages, renderIn } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);
const t = messages.en.NewCampaign;
const stored = () => parseNewCampaigns(sessionStorage.getItem(newCampaignsKey)).length;
const submit = (form: HTMLFormElement) => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));

test("two fast submits of Save make one Draft, and Save is disabled after the first", async () => {
  renderIn("en", <NewCampaignForm />);
  await fillToReview(t);
  const form = button(t.save).closest("form")!;
  // Two submits before React renders again, as a double click or two fast Enter presses.
  act(() => {
    submit(form);
    submit(form);
  });
  expect(stored()).toBe(1);
  expect(mocks.push).toHaveBeenCalledTimes(1);
  expect(button(t.save).disabled).toBe(true);
});
