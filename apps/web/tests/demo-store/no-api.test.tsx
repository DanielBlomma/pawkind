import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(f: File) => Promise<string>>(), own: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.own, saveOwnRevision: mocks.own }));
vi.mock("../../lib/ownUpdateActions", () => ({ publishOwnUpdate: mocks.own }));

import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { renderForm, toPreview } from "../campaign-update/form";
import { demoCampaigns, demoUpdates } from "../helpers/demoStore";
import { fillToReview } from "../new-campaign/flow";
import { button, messages, renderIn } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";

resetMocks(mocks);

// #3112, #3517: the one request is the photo suggestion (B-144).
test("a demo campaign and update never go to the API or a server action", async () => {
  const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 503 }));
  renderIn("en", <NewCampaignForm />);
  const t = messages.en;
  await fillToReview(t.NewCampaign);
  fireEvent.click(button(t.NewCampaign.save));
  await waitFor(() => expect(mocks.push).toHaveBeenCalledTimes(1));
  cleanup();
  renderForm("en");
  await toPreview("en", "Milo is well.");
  fireEvent.click(button(t.Update.send));
  await waitFor(() => expect(mocks.push).toHaveBeenCalledTimes(2));
  expect([demoCampaigns().length, demoUpdates().length]).toEqual([1, 1]);
  expect(fetch.mock.calls.map(([url]) => `${url}`)).toEqual(["/api/species/suggestion"]);
  expect(mocks.own).not.toHaveBeenCalled();
  fetch.mockRestore();
});
