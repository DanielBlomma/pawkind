import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), read: vi.fn(), create: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { readPending } from "../../lib/pendingRecord";
import { button, photoUrl } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { approved, bobbyDraft, messages } from "./helpers";
import { continueStep2 } from "./newOwn";

resetMocks(mocks);
beforeEach(() => mocks.replace.mockReset());
afterEach(() => vi.unstubAllGlobals());

test.each(["en", "ms"] as const)("in %s, one draft, also after a lost answer", async (locale) => {
  const { NewCampaign: t, OwnCampaign: own } = messages[locale];
  mocks.create.mockReset().mockResolvedValueOnce({ error: "unavailable" }).mockResolvedValue({ campaign: bobbyDraft });
  await continueStep2(locale);
  expect(screen.getByText(t.factsLock)).toBeTruthy();
  expect((await screen.findByRole("alert")).textContent).toBe(own.unavailable);
  fireEvent.click(button(t.continue));
  fireEvent.click(button(t.continue));
  await waitFor(() => expect(mocks.replace).toHaveBeenCalled());
  expect(mocks.replace).toHaveBeenCalledWith(`/${locale}/shelters/drafts/${bobbyDraft.id}?dashboard=own`);

  const [first, second] = mocks.create.mock.calls;
  expect(first[1]).toMatchObject({ locale, facts: { ...bobbyDraft.facts, age: "" } });
  expect(second).toEqual(first);
  expect(readPending(approved.shelterId)).toEqual({ made: bobbyDraft.id, photos: { [bobbyDraft.id]: { photo: photoUrl, photoSha256: "hash" } } });
});
