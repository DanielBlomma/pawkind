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
import { approved, bobbyDraft, messages, renderOwn } from "./helpers";

resetMocks(mocks);
const t = messages.en.NewCampaign;

test("Save sends the facts and the photo hash to the API, keeps no tab draft, and opens the draft", async () => {
  mocks.create.mockReset().mockResolvedValueOnce({ error: "unavailable" }).mockResolvedValueOnce({ campaign: bobbyDraft });
  renderOwn(<NewCampaignForm />);
  await fillToReview(t);
  fireEvent.click(button(t.save));
  await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(messages.en.OwnCampaign.unavailable));
  expect(button(t.save).disabled).toBe(false);
  fireEvent.click(button(t.save));
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(`/en/shelters/drafts/${bobbyDraft.id}?dashboard=own`));
  const evidence = { name: "estimate.pdf", type: "application/pdf" };
  const facts = { animal_name: "Bobby", species: "dog", age: "", care_need: "Surgery on a broken leg", target: 1500, evidence };
  expect(mocks.create).toHaveBeenCalledWith(approved.shelterId, "en", facts, undefined, "hash");
  expect(mocks.create).toHaveBeenCalledTimes(2);
  expect(sessionStorage.length).toBe(0);
});
