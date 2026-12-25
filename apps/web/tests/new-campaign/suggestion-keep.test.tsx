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

test("the shelter continues while the form waits, and a later answer or a new photo never replaces its choice", async () => {
  stubFetch();
  renderIn("en", <NewCampaignForm />);
  await photoStep(t);
  expect(field(t.species.cat).checked || field(t.species.dog).checked).toBe(false);
  fireEvent.click(field(t.species.dog));
  calls[0].resolve(answer("cat"));
  await settle();
  fireEvent.click(button(t.back));
  await photoStep(t);
  // After a choice, a new photo sends no request.
  expect(calls).toHaveLength(1);
  expect(field(t.species.dog).checked).toBe(true);
  expect(screen.queryByText(t.speciesSuggested)).toBeNull();
  expect(liveRegion()).toBe("");
});

test("a new photo removes the suggested type of the earlier photo while the form waits", async () => {
  stubFetch();
  renderIn("en", <NewCampaignForm />);
  await photoStep(t);
  calls[0].resolve(answer("cat"));
  await screen.findByText(t.speciesSuggested);
  fireEvent.click(button(t.back));
  await photoStep(t);
  expect(field(t.species.cat).checked || field(t.species.dog).checked).toBe(false);
  expect(liveRegion()).toBe("");
});
