import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { photoStep } from "../new-campaign/flow";
import { field, messages, renderIn } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { expectSpellCheck } from "./check";

resetMocks(mocks);

test.each(["en", "ms"] as const)("in %s, the free text facts of step 2 have the spell check in the page language", async (locale) => {
  const t = messages[locale].NewCampaign;
  renderIn(locale, <NewCampaignForm />);
  await photoStep(t);
  expectSpellCheck(t.ageLabel, locale);
  expectSpellCheck(t.careNeedLabel, locale);
  // A name and an amount are not free text: they do not change.
  for (const label of [t.animalNameLabel, t.targetLabel]) {
    expect(field(label).getAttribute("spellcheck")).toBeNull();
    expect(field(label).getAttribute("lang")).toBeNull();
  }
});
