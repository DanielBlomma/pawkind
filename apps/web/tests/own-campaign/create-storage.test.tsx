import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), read: vi.fn(), create: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { field } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { messages } from "./helpers";
import { continueStep2 } from "./newOwn";

resetMocks(mocks);
afterEach(() => vi.restoreAllMocks());

test.each(["en", "ms"] as const)("in %s, when the tab cannot keep the request, nothing goes to the API and the input stays", async (locale) => {
  const t = messages[locale].NewCampaign;
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  await continueStep2(locale);
  expect((await screen.findByRole("alert")).textContent).toBe(t.storageError);
  expect(mocks.create).not.toHaveBeenCalled();
  expect([field(t.careNeedLabel).value, field(t.careNeedLabel).matches(":disabled")]).toEqual(["Surgery on a broken leg", false]);
});
