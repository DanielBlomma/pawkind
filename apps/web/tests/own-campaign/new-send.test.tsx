import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>(), create: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create, publishOwnRevision: mocks.publish }));

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { fillToReview } from "../new-campaign/flow";
import { button, type } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { browserFetch } from "../send/browserFetch";
import { approved, messages, renderOwn, revised } from "./helpers";

resetMocks(mocks);
afterEach(() => vi.unstubAllGlobals());
const { NewCampaign: t, DraftEditor: editor, OwnCampaign: own } = messages.en;

test("Send from step 3 makes one campaign with its text, sends that revision, and a retry makes no second campaign", async () => {
  const calls = browserFetch();
  history.replaceState(null, "", "/en/shelters/new?dashboard=own");
  const made = revised(2, "Edited");
  mocks.create.mockReset().mockResolvedValue({ campaign: made });
  mocks.publish.mockReset().mockResolvedValueOnce({ error: "unavailable" }).mockResolvedValueOnce({ campaign: made });
  renderOwn(<NewCampaignForm />);
  await fillToReview(t);
  type(editor.parts.title, "Edited");
  type(editor.parts.story, made.revision.parts.story);
  type(editor.parts.need, made.revision.parts.need);
  fireEvent.click(button(editor.send));
  await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(own.unavailable));
  expect(mocks.create.mock.calls[0][3]).toEqual(made.revision.parts);
  // The campaign is in the API now: a reload opens it, and its facts cannot change.
  expect(location.pathname + location.search).toBe(`/en/shelters/drafts/${made.id}?dashboard=own`);
  expect(screen.queryByRole("button", { name: t.back })).toBeNull();

  fireEvent.click(button(editor.send));
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/en/shelters"));
  expect(mocks.create).toHaveBeenCalledTimes(1);
  expect(mocks.publish.mock.calls).toEqual(Array(2).fill([approved.shelterId, made.id, 2]));
  expect(calls.filter(([, url]) => url.endsWith("/photos"))).toHaveLength(1);
});
