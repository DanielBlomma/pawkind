import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn(), create: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create, publishOwnRevision: mocks.publish }));

import { screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { resetMocks } from "../new-campaign/mocks";
import { browserFetch } from "../send/browserFetch";
import { approved, click, messages } from "./helpers";
import { made, typeInStep3 } from "./newOwn";

resetMocks(mocks);
afterEach(() => vi.unstubAllGlobals());
const { NewCampaign: t, DraftEditor: editor, OwnCampaign: own } = messages.en;

test("Send from step 3 makes one campaign and sends its text; a retry makes no second campaign", async () => {
  const calls = browserFetch();
  mocks.publish.mockReset().mockResolvedValueOnce({ error: "unavailable" }).mockResolvedValueOnce({ campaign: made });
  await typeInStep3(mocks.create);
  click(editor.send);
  await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(own.unavailable));
  expect(mocks.create.mock.calls[0][3]).toEqual(made.revision.parts);
  // A reload opens the campaign, and its facts cannot change.
  expect(location.pathname + location.search).toBe(`/en/shelters/drafts/${made.id}?dashboard=own`);
  expect(screen.queryByRole("button", { name: t.back })).toBeNull();

  click(editor.send);
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/en/shelters"));
  expect(mocks.create).toHaveBeenCalledTimes(1);
  expect(mocks.publish.mock.calls).toEqual(Array(2).fill([approved.shelterId, made.id, 2]));
  expect(calls.filter(([, url]) => url.endsWith("/photos"))).toHaveLength(1);
});
