import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), read: vi.fn(), create: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { button, photo, selectFile } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { browserFetch } from "../send/browserFetch";
import { bobbyDraft, messages } from "./helpers";
import { continueStep2 } from "./newOwn";

resetMocks(mocks);
afterEach(() => vi.unstubAllGlobals());

test.each(["en", "ms"] as const)("in %s, after a failed photo upload step 2 stays, and Continue uploads another photo to the same draft", async (locale) => {
  const t = messages[locale].NewCampaign;
  mocks.replace.mockReset();
  mocks.create.mockReset().mockResolvedValue({ campaign: bobbyDraft });
  browserFetch(503);
  await continueStep2(locale);
  expect((await screen.findByRole("alert")).textContent).toBe(t.photoError);
  expect(mocks.replace).not.toHaveBeenCalled();

  fireEvent.click(button(t.back));
  await selectFile(t.photoLabel, photo);
  fireEvent.click(button(t.continue));
  const calls = browserFetch();
  fireEvent.click(button(t.continue));
  await waitFor(() => expect(mocks.replace).toHaveBeenCalledTimes(1));
  expect(calls.filter(([, url]) => url.endsWith(`/${bobbyDraft.id}/photos`))).toHaveLength(1);
  expect(mocks.create).toHaveBeenCalledTimes(1);
  const body = calls[0][2] as FormData;
  expect([body.get("key"), body.get("photo_sha256")]).toEqual([mocks.create.mock.calls[0][1].key, "hash"]);
});
