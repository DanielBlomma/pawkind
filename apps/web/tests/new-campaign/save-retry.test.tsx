import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { demoCampaigns } from "../helpers/demoStore";
import { fillToReview } from "./flow";
import { button, messages, renderIn } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);
const t = messages.en.NewCampaign;
const stored = () => demoCampaigns().length;

test("a second Save after a failed save works and makes one Draft", async () => {
  renderIn("en", <NewCampaignForm />);
  await fillToReview(t);
  const full = () => {
    throw new DOMException("full", "QuotaExceededError");
  };
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(full);
  fireEvent.click(button(t.save));
  expect((await screen.findByRole("alert")).textContent).toContain(t.saveError);
  expect(mocks.push).not.toHaveBeenCalled();
  expect(button(t.save).disabled).toBe(false);
  fireEvent.click(button(t.save));
  setItem.mockRestore();
  await waitFor(() => expect(mocks.push).toHaveBeenCalled());
  expect(stored()).toBe(1);
  expect(mocks.push).toHaveBeenCalledTimes(1);
});
