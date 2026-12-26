import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), read: vi.fn(), create: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks, usePathname: () => "/en/shelters/new" }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { NewCampaignPage } from "../../components/newCampaign/NewCampaignPage";
import { button, field } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { browserFetch } from "../send/browserFetch";
import { bobbyDraft, messages, renderOwn } from "./helpers";
import { continueStep2 } from "./newOwn";

resetMocks(mocks);
afterEach(() => vi.unstubAllGlobals());
const t = messages.en.NewCampaign;
const care = () => field(t.careNeedLabel);

test("a reload after a lost answer opens step 2 with the locked facts, and Continue sends the same request", async () => {
  mocks.create.mockReset().mockResolvedValueOnce({ error: "unavailable" }).mockResolvedValue({ campaign: bobbyDraft });
  browserFetch();
  await continueStep2("en");
  await screen.findByRole("alert");
  cleanup();
  renderOwn(<NewCampaignPage />);
  await screen.findByRole("alert");
  expect([care().value, care().matches(":disabled")]).toEqual(["Surgery on a broken leg", true]);
  fireEvent.click(button(t.continue));
  await waitFor(() => expect(mocks.replace).toHaveBeenCalled());
  const [first, second] = mocks.create.mock.calls;
  expect(second).toEqual(first);
});
