import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn(), create: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create, publishOwnRevision: mocks.publish }));

import { screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { photo, selectFile } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { click, messages } from "../own-campaign/helpers";
import { made, typeInStep3 } from "../own-campaign/newOwn";
import { browserFetch } from "./browserFetch";

resetMocks(mocks);
afterEach(() => vi.unstubAllGlobals());
const { NewCampaign: t, OwnCampaign: own } = messages.en;

test("after a failed photo upload, a second Save stays until the photo field uploads a photo, for the same campaign", async () => {
  browserFetch(500);
  await typeInStep3(mocks.create);
  for (const push of [1, 2]) {
    click(t.save);
    await waitFor(() => expect(screen.getByRole("alert").textContent, `push ${push}`).toContain(own.missing.photo));
    expect(mocks.push).not.toHaveBeenCalled();
  }
  browserFetch();
  await selectFile(t.photoLabel, photo);
  await waitFor(() => expect(screen.queryByLabelText(t.photoLabel)).toBeNull());
  click(t.save);
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(`/en/shelters/drafts/${made.id}?dashboard=own`));
  expect(mocks.create).toHaveBeenCalledTimes(1);
});
