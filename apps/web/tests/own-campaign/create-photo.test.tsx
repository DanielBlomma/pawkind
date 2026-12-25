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

test.each(["en", "ms"] as const)("in %s, another photo is possible for the same draft only when the API refused the first", async (locale) => {
  const t = messages[locale].NewCampaign;
  mocks.replace.mockReset();
  mocks.create.mockReset().mockResolvedValue({ campaign: bobbyDraft });
  browserFetch(503);
  await continueStep2(locale);
  expect((await screen.findByRole("alert")).textContent).toBe(t.photoError);
  expect(button(t.back).disabled).toBe(true);
  browserFetch(415);
  fireEvent.click(button(t.continue));
  await screen.findByText(t.photoRefusedError);

  fireEvent.click(button(t.back));
  await selectFile(t.photoLabel, photo);
  fireEvent.click(button(t.continue));
  const calls = browserFetch();
  fireEvent.click(button(t.continue));
  await waitFor(() => expect(mocks.replace).toHaveBeenCalledTimes(1));
  expect(mocks.create).toHaveBeenCalledTimes(1);
  const [[, url, body]] = calls;
  expect(url).toContain(`/${bobbyDraft.id}/photos`);
  expect([(body as FormData).get("first"), (body as FormData).get("photo_sha256")]).toEqual(["true", "hash"]);
});
