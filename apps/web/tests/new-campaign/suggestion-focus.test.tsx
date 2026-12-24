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
import { answer, calls, settle, stubFetch, unstubAfterEach } from "./suggestion";

resetMocks(mocks);
unstubAfterEach();
const t = messages.en.NewCampaign;

test("the answer does not move the focus, and the radios stay native radios in one group", async () => {
  stubFetch();
  renderIn("en", <NewCampaignForm />);
  await photoStep(t);
  field(t.animalNameLabel).focus();
  calls[0].resolve(answer("cat"));
  await settle();
  expect(field(t.species.cat).checked).toBe(true);
  expect(document.activeElement).toBe(field(t.animalNameLabel));
  for (const radio of [field(t.species.cat), field(t.species.dog)]) {
    expect([radio.type, radio.name, radio.tabIndex, radio.disabled]).toEqual(["radio", "species", 0, false]);
  }
});
