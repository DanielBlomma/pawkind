import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { fillFacts, photoStep } from "./flow";
import { button, field, heading, messages, renderIn, stepText } from "./helpers";
import { resetMocks } from "./mocks";
import { answer, liveRegion, settle, stubAnswer, unstubAfterEach } from "./suggestion";

resetMocks(mocks);
unstubAfterEach();
const t = messages.en.NewCampaign;

const cases: [string, () => Promise<Response>][] = [
  ["no suggestion (a low confidence or no model)", async () => answer(null)],
  ["an API error", async () => answer("cat", 502)],
  ["a network error", async () => Promise.reject(new TypeError("fetch failed"))],
  ["a body that is not JSON", async () => ({ ok: true, json: async () => JSON.parse("<html>") }) as Response],
];

test.each(cases)("with %s, nothing is selected, no error shows, and the form works as before", async (_name, make) => {
  stubAnswer(make);
  renderIn("en", <NewCampaignForm />);
  await photoStep(t);
  await settle();
  expect(field(t.species.cat).checked || field(t.species.dog).checked).toBe(false);
  expect(screen.queryByText(t.speciesSuggested)).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(liveRegion()).toBe("");
  await fillFacts(t);
  fireEvent.click(button(t.continue));
  expect(heading()).toContain(stepText(t, 3));
});
