import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>(), create: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { fillToReview } from "../new-campaign/flow";
import { button } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { messages, renderOwn } from "../own-campaign/helpers";

resetMocks(mocks);
const t = messages.en.NewCampaign;

/** B-33 T3: a second 429 gives a new alert element, so that a screen reader announces it again. */
test("a second 429 save of a new campaign shows a new alert", async () => {
  let answer: (result: unknown) => void = () => {};
  mocks.create.mockReset().mockResolvedValueOnce({ error: "tooMany" });
  mocks.create.mockReturnValueOnce(new Promise((done) => (answer = done)));
  renderOwn(<NewCampaignForm />);
  await fillToReview(t);
  fireEvent.click(button(t.save));
  const first = await screen.findByRole("alert");
  fireEvent.click(button(t.save));
  expect(screen.queryByRole("alert")).toBeNull();
  await act(async () => answer({ error: "tooMany" }));
  const second = await screen.findByRole("alert");
  expect([second.textContent, second === first]).toEqual([messages.en.OwnCampaign.tooMany, false]);
});
