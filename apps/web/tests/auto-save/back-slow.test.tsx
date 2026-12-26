import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { demoKey } from "../../lib/demo/demoStore";
import { demoCampaigns } from "../helpers/demoStore";
import { fillToReview } from "../new-campaign/flow";
import { button, messages, renderIn, type } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { later } from "../shelter-page/later";
import { slow } from "./slow";

resetMocks(mocks);
const { NewCampaign: t, DraftEditor: d } = messages.en;

test("a slow save from before Back does not replace the corrected facts", async () => {
  renderIn("en", <NewCampaignForm />);
  await fillToReview(t);
  await screen.findByText(d.saveStatus.saved);
  const lock = later(undefined);
  void navigator.locks.request(demoKey, () => lock.promise);
  type(d.parts.story, "Bobby likes walks.");
  fireEvent.click(button(t.back));
  type(t.careNeedLabel, "A new cast");
  fireEvent.click(button(t.continue));
  await act(() => new Promise((done) => setTimeout(done, 50)));
  await act(async () => lock.answer());
  await screen.findByText(d.saveStatus.saved, undefined, slow);
  expect(demoCampaigns()).toMatchObject([{ careNeed: "A new cast", parts: { story: "Bobby likes walks." } }]);
});
