import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { photoStep } from "./flow";
import { field, messages, renderIn } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);
const t = messages.en.NewCampaign;

// B-22: the API refuses longer facts (Facts in services/api/app/shelter_campaigns/schemas.py), so step 2 keeps them.
test("the text facts of step 2 keep the length limits of the API: 100, 50 and 300 characters", async () => {
  renderIn("en", <NewCampaignForm />);
  await photoStep(t);
  const limits = [t.animalNameLabel, t.ageLabel, t.careNeedLabel].map((label) => field(label).maxLength);
  expect(limits).toEqual([100, 50, 300]);
  expect(field(t.targetLabel).maxLength).toBe(-1);
});
