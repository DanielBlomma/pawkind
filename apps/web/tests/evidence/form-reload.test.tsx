import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), read: vi.fn(), create: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks, usePathname: () => "/en/shelters/new" }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignPage } from "../../components/newCampaign/NewCampaignPage";
import { evidenceOnItsWay } from "../../lib/evidenceOnItsWay";
import { button, description } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { bobbyDraft, messages, renderOwn } from "../own-campaign/helpers";
import { continueStep2 } from "../own-campaign/newOwn";
import { evidenceField, resetEvidence } from "./editor";

resetMocks(mocks);
resetEvidence();
const t = messages.en.NewCampaign;
const failThenMake = () => mocks.create.mockReset().mockResolvedValueOnce({ error: "unavailable" }).mockResolvedValue({ campaign: bobbyDraft });

test("a reload loses the file: the form does not name it, and makes the draft without it", async () => {
  failThenMake();
  mocks.replace.mockReset();
  await continueStep2("en");
  await screen.findByRole("alert");
  cleanup();
  renderOwn(<NewCampaignPage />);
  await screen.findByRole("alert");
  expect(description(evidenceField()!)).not.toContain("estimate.pdf");
  fireEvent.click(button(t.continue));
  await waitFor(() => expect(mocks.replace).toHaveBeenCalled());
  expect(evidenceOnItsWay.size).toBe(0);
});
