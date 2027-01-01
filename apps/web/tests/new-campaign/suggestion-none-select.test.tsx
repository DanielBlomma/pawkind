import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
import { fireEvent } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { photoStep } from "./flow";
import { field, messages, renderIn } from "./helpers";
import { resetMocks } from "./mocks";
import { answer, settle, stubAnswer, unstubAfterEach, type Species } from "./suggestion";

resetMocks(mocks);
unstubAfterEach();
const t = messages.en.NewCampaign;
const selected = () => (["cat", "dog"] as const).filter((species) => field(t.species[species]).checked);

/** fireEvent can also change a disabled radio, so the test first checks that a user can select it. */
function select(species: Species) {
  expect(field(t.species[species]).matches(":disabled")).toBe(false);
  fireEvent.click(field(t.species[species]));
  expect(selected()).toEqual([species]);
}

const orders: [Species, Species][] = [["cat", "dog"], ["dog", "cat"]];

// The gate of the cat or dog model stops only the suggestion, not the choice of the shelter (B-173).
test.each(orders)("with no suggestion, the shelter can select %s first, and then %s", async (first, second) => {
  stubAnswer(async () => answer(null));
  renderIn("en", <NewCampaignForm />);
  await photoStep(t);
  await settle();
  expect(fetch).toHaveBeenCalledOnce();
  expect(selected()).toEqual([]);
  select(first);
  select(second);
});
