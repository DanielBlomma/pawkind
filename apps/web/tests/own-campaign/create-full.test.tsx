import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), read: vi.fn(), create: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { readPending } from "../../lib/pendingDraft";
import { button } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { browserFetch } from "../send/browserFetch";
import { approved, bobbyDraft, messages } from "./helpers";
import { continueStep2 } from "./newOwn";

resetMocks(mocks);
afterEach(() => (vi.unstubAllGlobals(), vi.restoreAllMocks()));
const t = messages.en.NewCampaign;

test("when the tab cannot keep the end of the request, the page stays with an error, and Continue opens the same draft", async () => {
  mocks.create.mockResolvedValue({ campaign: bobbyDraft });
  browserFetch();
  const original = Storage.prototype.setItem;
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
    if (value.includes("done")) throw new DOMException("full", "QuotaExceededError");
    original.call(this, key, value);
  });
  await continueStep2("en");
  expect((await screen.findByRole("alert")).textContent).toBe(t.storageError);
  expect(mocks.replace).not.toHaveBeenCalled();
  expect(readPending(approved.shelterId)).toMatchObject({ id: bobbyDraft.id });
  setItem.mockRestore();
  fireEvent.click(button(t.continue));
  await waitFor(() => expect(mocks.replace).toHaveBeenCalledTimes(1));
  expect(mocks.create).toHaveBeenCalledTimes(1);
});
