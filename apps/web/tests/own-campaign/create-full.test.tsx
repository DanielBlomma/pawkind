import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), read: vi.fn(), create: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { button, field } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { bobbyDraft, messages } from "./helpers";
import { continueStep2 } from "./newOwn";

resetMocks(mocks);
afterEach(() => vi.restoreAllMocks());
const t = messages.en.NewCampaign;

test("when the tab cannot keep the made draft, step 2 stays with an error, and Continue gives the same draft", async () => {
  mocks.create.mockResolvedValue({ campaign: bobbyDraft });
  const original = Storage.prototype.setItem;
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
    if (value.includes('"made"')) throw new DOMException("full", "QuotaExceededError");
    original.call(this, key, value);
  });
  await continueStep2("en");
  expect((await screen.findByRole("alert")).textContent).toBe(t.storageError);
  expect([field(t.careNeedLabel).matches(":disabled"), button(t.back).disabled]).toEqual([true, false]);
  expect(mocks.replace).not.toHaveBeenCalled();
  setItem.mockRestore();
  fireEvent.click(button(t.continue));
  await waitFor(() => expect(mocks.replace).toHaveBeenCalledTimes(1));
  const [first, second] = mocks.create.mock.calls;
  expect(second).toEqual(first);
});
