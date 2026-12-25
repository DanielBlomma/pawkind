import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), read: vi.fn(), create: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks, usePathname: () => "/en/shelters/new" }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { NewCampaignPage } from "../../components/newCampaign/NewCampaignPage";
import { readPending } from "../../lib/pendingDraft";
import { resetMocks } from "../new-campaign/mocks";
import { browserFetch } from "../send/browserFetch";
import { approved, bobbyDraft, renderOwn } from "./helpers";
import { continueStep2 } from "./newOwn";

resetMocks(mocks);
afterEach(() => vi.unstubAllGlobals());
const address = `/en/shelters/drafts/${bobbyDraft.id}?dashboard=own`;

test("a reload before the draft page opens goes to the made draft, and only that page ends the request", async () => {
  mocks.create.mockResolvedValue({ campaign: bobbyDraft });
  browserFetch();
  await continueStep2("en");
  await waitFor(() => expect(mocks.replace).toHaveBeenCalledTimes(1));
  cleanup();
  renderOwn(<NewCampaignPage />);
  await waitFor(() => expect(mocks.replace.mock.calls).toEqual([[address], [address]]));
  cleanup();
  renderOwn(<OwnDraft id={bobbyDraft.id} found={null} />);
  expect(readPending(approved.shelterId)).toEqual({ done: bobbyDraft.id });
  cleanup();
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
  expect(readPending(approved.shelterId)).toBeNull();
});
