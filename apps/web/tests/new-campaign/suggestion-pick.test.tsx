import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { photoStep } from "./flow";
import { button, field, messages, renderIn } from "./helpers";
import { resetMocks } from "./mocks";
import { answer, calls, liveRegion, settle, stubFetch, unstubAfterEach } from "./suggestion";

resetMocks(mocks);
unstubAfterEach();
const t = messages.en.NewCampaign;

async function suggestCat() {
  stubFetch();
  renderIn("en", <NewCampaignForm />);
  await photoStep(t);
  calls[0].resolve(answer("cat"));
  await settle();
}

test("after a click on the other type and back, the type is the choice of the shelter, with no line", async () => {
  await suggestCat();
  fireEvent.click(field(t.species.dog));
  fireEvent.click(field(t.species.cat));
  expect(field(t.species.cat).checked).toBe(true);
  expect(screen.queryByText(t.speciesSuggested)).toBeNull();
  expect(liveRegion()).toBe("");
});

test("a click on the suggested radio keeps it, and the next photo asks for no suggestion", async () => {
  await suggestCat();
  fireEvent.click(field(t.species.cat));
  fireEvent.click(button(t.back));
  await photoStep(t);
  // After a choice of the shelter, a new photo sends no request.
  expect(calls).toHaveLength(1);
  expect(field(t.species.cat).checked).toBe(true);
  expect(screen.queryByText(t.speciesSuggested)).toBeNull();
});
