import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>(), create: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { fillToReview } from "../new-campaign/flow";
import { button, field } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { messages, renderOwn } from "../own-campaign/helpers";

resetMocks(mocks);
const t = messages.en.NewCampaign;

/** B-33 T3: a new campaign above the rate limit shows an alert, and the form keeps the facts. */
test("a 429 for a new campaign shows the too-many alert, and step 2 keeps the facts; a second 429 shows a new alert", async () => {
  mocks.create.mockReset().mockResolvedValue({ error: "tooMany" });
  renderOwn(<NewCampaignForm />);
  await fillToReview(t);
  const first = await screen.findByRole("alert");
  expect(first.textContent).toBe(messages.en.OwnCampaign.tooMany);
  expect(field(t.careNeedLabel).value).toBe("Surgery on a broken leg");
  fireEvent.click(button(t.continue));
  expect(screen.queryByRole("alert")).toBeNull();
  expect(await screen.findByRole("alert")).not.toBe(first);
  expect(mocks.create).toHaveBeenCalledTimes(2);
});
