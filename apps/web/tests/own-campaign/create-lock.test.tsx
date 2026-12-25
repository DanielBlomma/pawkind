import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), read: vi.fn(), create: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { act } from "@testing-library/react";
import { expect, test } from "vitest";

import { field } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { later } from "../shelter-page/later";
import { messages } from "./helpers";
import { continueStep2 } from "./newOwn";

resetMocks(mocks);
const t = messages.en.NewCampaign;
const care = () => field(t.careNeedLabel);

test("the facts are locked while the API makes the draft, and open again when it refuses the request", async () => {
  const refusal = later({ error: "refused" });
  mocks.create.mockReset().mockReturnValueOnce(refusal.promise);
  await continueStep2("en");
  expect(care().matches(":disabled")).toBe(true);
  await act(async () => refusal.answer());
  expect(care().matches(":disabled")).toBe(false);
  expect(sessionStorage).toHaveLength(0);
});
